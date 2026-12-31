#!/bin/sh
# Usage: state.sh <dir>
# Writes into <dir> what an agent may work from:
#   state.md       main, pull requests and approved issues, with failure logs beside it
#   issues/<n>.md  each approved issue, with only the comments of trusted people
#   job            the one thing an agent should do now, empty if there is none
#   main           failed runs of main in a row
#   progress       changes when a session achieves something. A comment by an
#                  agent does not count.
# An issue is approved when it carries `ready` and nobody without write
# permission touched its title or description afterwards.
set -eu

dir=${1:?usage: state.sh <dir>}
repo=${GH_REPO:?}
here=$(cd "$(dirname "$0")" && pwd)
export repo
mkdir -p "$dir/issues"

runs() { # <workflow> <branch> <jq over the finished runs, newest first>
  gh api --method GET "repos/$repo/actions/workflows/$1/runs" -f branch="$2" -f status=completed -F per_page=100 \
    --jq "[.workflow_runs[] | select(.head_repository.full_name == env.repo)] | $3"
}

running() { # <workflow> <branch>
  gh api --method GET "repos/$repo/actions/workflows/$1/runs" -f branch="$2" -F per_page=20 \
    --jq '[.workflow_runs[] | select(.head_repository.full_name == env.repo and .status != "completed")] | length'
}

gh api "repos/$repo/git/matching-refs/heads/" --jq '.[] | .ref + " " + .object.sha' | grep -E '^refs/heads/(change|product)/' > "$dir/progress" || true

failed=$(runs main.yml main 'map(.conclusion == "failure") | index(false) // length')
echo "$failed" > "$dir/main"
fix_main=
{
  echo "# State"
  echo
  echo "- main: $failed failed runs in a row."
  if [ "$failed" -gt 0 ]; then
    gh run view "$(runs main.yml main '.[0].id')" --log-failed > "$dir/main.log"
    echo "  Log: $dir/main.log"
  fi
} > "$dir/state.md"
# After three failures, or while an issue about it is open, main is not a job
# of its own. A run in progress may already hold the fix.
if [ "$failed" -gt 0 ] && [ "$failed" -lt 3 ] && [ -z "$("$here/notice.sh" find main)" ] && [ "$(running main.yml main)" = 0 ]; then
  fix_main="fix main"
fi

gh pr list --author app/claude --state open --limit 1000 --json number,headRefName,isCrossRepository,autoMergeRequest,createdAt,mergeable,mergeStateStatus \
  --jq '.[] | select((.isCrossRepository | not) and (.headRefName | startswith("change/"))) | "\(.number) \(.headRefName) \(if .autoMergeRequest then "on" else "off" end) \(.createdAt) \(.mergeable) \(.mergeStateStatus)"' \
  > "$dir/pulls"

# Only runs since the pull request was opened count, so a new attempt starts fresh.
# While checks run, the last result is out of date, so there is nothing to fix yet.
fix_pull=
holds=
while read -r number branch merge opened mergeable status; do
  since="map(select(.created_at >= \"$opened\"))"
  failed=$(runs check.yml "$branch" "$since | map(select(.conclusion == \"failure\")) | length")
  latest=$(runs check.yml "$branch" "$since | .[0] | select(. != null and .conclusion != \"success\") | .id")
  result=$([ -n "$latest" ] && echo failed || echo "not failed")
  passed=$(runs check.yml "$branch" "$since | .[0].conclusion == \"success\"")
  if [ "$(running check.yml "$branch")" -gt 0 ]; then latest="" result="still running" passed=false; fi
  # GitHub blocks a pull request that passed only while it waits for the product owner.
  if [ "$passed" != true ] || [ "$status" != BLOCKED ]; then holds=true; fi
  echo "- Pull request $number, branch $branch: latest checks $result, $failed failed rounds, auto-merge $merge, merge $mergeable."
  if [ -n "$latest" ]; then
    gh run view "$latest" --log-failed > "$dir/$number.log" < /dev/null
    echo "  Log: $dir/$number.log"
  fi
  if [ -z "$fix_pull" ]; then
    if [ -n "$latest" ] && [ "$failed" -ge 3 ]; then
      fix_pull="give up on pull request $number"
    elif [ -n "$latest" ] || [ "$merge" = off ] || [ "$mergeable" = CONFLICTING ]; then
      fix_pull="fix pull request $number"
    fi
  fi
done < "$dir/pulls" >> "$dir/state.md"

# Issues whose pull request waits for approval.
gh pr list --state open --limit 1000 --json headRefName,isCrossRepository \
  --jq '[.[] | select((.isCrossRepository | not) and (.headRefName | test("^(change|product)/issue-[0-9]+(-|$)"))) | .headRefName | capture("/issue-(?<n>[0-9]+)").n | tonumber]' \
  > "$dir/unapproved.json"

# shellcheck disable=SC2016
gh api graphql --paginate --slurp -F owner="${repo%/*}" -F name="${repo#*/}" -f query='
  query($owner: String!, $name: String!, $endCursor: String) {
    repository(owner: $owner, name: $name) {
      pinnedIssues(first: 3) { nodes { issue { number } } }
      issues(first: 50, states: OPEN, labels: ["ready"], after: $endCursor) {
        pageInfo { hasNextPage endCursor }
        nodes {
          number title body
          author { __typename login }
          labels(first: 20) { nodes { name } }
          blockedBy(first: 50) { nodes { number state } }
          userContentEdits(first: 100) { nodes { editedAt editor { __typename login } } }
          comments(last: 100) { nodes { body createdAt author { __typename login } } }
          timelineItems(last: 100, itemTypes: [LABELED_EVENT, RENAMED_TITLE_EVENT]) { nodes {
            __typename
            ... on LabeledEvent { createdAt label { name } actor { __typename login } }
            ... on RenamedTitleEvent { createdAt actor { __typename login } }
          } }
        }
      }
    }
  }' > "$dir/raw.json"

# Of the bots, only the agents and the workflows of this repository are trusted,
# because anyone can make one. Everyone else is trusted if they may write to it.
jq -r '[.. | objects | select(.__typename == "User") | .login] | unique | .[]' "$dir/raw.json" > "$dir/logins"
while read -r login; do
  if "$here/trusted.sh" "$login" < /dev/null; then echo "$login"; fi
done < "$dir/logins" | jq -Rn '[inputs]' > "$dir/trusted.json"

jq --slurpfile trusted "$dir/trusted.json" --slurpfile unapproved "$dir/unapproved.json" '
  def bot: .__typename == "Bot" and (.login | IN("claude", "github-actions"));
  # What the page does not show, the product owner did not approve.
  def shown: gsub("<!--[\\s\\S]*?(-->|\\z)"; "") | gsub("(?m)^ {0,3}\\[[^\\]\\n]*\\]:[ \\t]*#.*$"; "")
    | gsub("[\\x{00AD}\\x{200B}\\x{200C}\\x{200E}\\x{200F}\\x{202A}-\\x{202E}\\x{2060}-\\x{206F}\\x{FEFF}\\x{E0000}-\\x{E007F}]"; "");
  def ok: . != null and (bot or (.login as $l | $trusted[0] | index($l) != null));
  (.[0].data.repository.pinnedIssues.nodes | map(.issue.number)) as $pinned
  | [.[].data.repository.issues.nodes[]
    | (.timelineItems.nodes | map(select(.__typename == "LabeledEvent" and .label.name == "ready")) | last) as $ready
    | select($ready != null)
    # Setting labels already needs permission. An agent may approve only its own issues.
    | select($ready.actor | ok)
    | select(($ready.actor | bot | not) or (.author | . != null and bot))
    | select(all(.userContentEdits.nodes[]; .editedAt <= $ready.createdAt or (.editor | ok)))
    | select(all(.timelineItems.nodes[] | select(.__typename == "RenamedTitleEvent"); .createdAt <= $ready.createdAt or (.actor | ok)))
    | {number, title: (.title | shown), body: (.body | shown),
       labels: [.labels.nodes[].name],
       pinned: (.number as $n | $pinned | index($n) != null),
       blocked: [.blockedBy.nodes[] | select(.state == "OPEN") | .number],
       comments: [.comments.nodes[] | select(.author | ok) | {createdAt, body: (.body | shown), by: (if .author | bot then "agent" else "product owner" end)}]}
    | .waiting = (.labels | any(. == "question" or . == "help wanted")) or (.number as $n | $unapproved[0] | index($n) != null)]
  | sort_by([(.labels | index("bug") == null), (.pinned | not), .number])' "$dir/raw.json" > "$dir/issues.json"
rm "$dir/raw.json" "$dir/logins" "$dir/trusted.json" "$dir/unapproved.json"

jq -r '.[].number' "$dir/issues.json" | while read -r number; do
  jq -r --argjson n "$number" '.[] | select(.number == $n)
    | "# \(.title)\n\nLabels: \(.labels | join(", "))\n\n\(.body)\n" + ([.comments[] | "\n## Comment by the \(.by), \(.createdAt)\n\n\(.body)\n"] | join(""))' \
    "$dir/issues.json" > "$dir/issues/$number.md"
done

{
  echo
  echo "Approved issues, in the order to work on them:"
  echo
  jq -r --arg dir "$dir" '.[] | "- #\(.number) \(.labels - ["ready"] | join(", ")): "
    + (if .waiting then "waits for the product owner" elif .blocked != [] then "blocked by \(.blocked | map("#\(.)") | join(", "))" else "can start" end)
    + (if .pinned then ", pinned" else "" end) + ". Text: \($dir)/issues/\(.number).md"' "$dir/issues.json"
} >> "$dir/state.md"

# One change at a time: a pull request holds back everything else until it waits
# only for the product owner.
if [ -n "$fix_pull$holds" ]; then
  echo "$fix_pull"
elif [ -n "$fix_main" ]; then
  echo "$fix_main"
else
  jq -r 'map(select((.waiting | not) and .blocked == [])) | .[0] | select(. != null) | "build issue \(.number)"' "$dir/issues.json"
fi | sed '/^$/d' > "$dir/job"

{
  cut -d' ' -f1-4 "$dir/pulls"
  jq -c '.[] | .comments |= map(select(.by != "agent"))' "$dir/issues.json"
} >> "$dir/progress"

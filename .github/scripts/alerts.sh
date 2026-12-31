#!/bin/bash
# Usage: alerts.sh file | fix <dir> | add <dir>
#   file  opens an issue for each code scanning alert on main that has none, and
#         deletes GitHub's fixes of alerts that are no longer open
#   fix   has GitHub commit its own fix of the alerts that the issue of the job
#         links to, each to the branch autofix/alert-<number>
#   add   adds the details of these alerts to the file of that issue in <dir>.
#         Logs and artifacts are public, so only the job that runs the agent may
#         call this, and it must not upload <dir>.
#   JOB   what the session is told to do, for `fix` and `add`
set -euo pipefail

command=${1:?usage: alerts.sh file | fix <dir> | add <dir>}
repo=${GH_REPO:?}
here=$(cd "$(dirname "$0")" && pwd)
link=${GITHUB_SERVER_URL:-https://github.com}/$repo/security/code-scanning
api=repos/$repo/code-scanning/alerts

linked() { # reads text, prints the alerts it links to
  { grep -oE "$link/[0-9]+" || true; } | sed 's|.*/||' | sort -nu
}

branches() {
  gh api "repos/$repo/git/matching-refs/heads/autofix/alert-" --jq '.[].ref | ltrimstr("refs/heads/autofix/alert-")'
}

file() {
  local open known branch number path
  open=$(gh api --paginate "$api?state=open&per_page=100" --jq '.[] | "\(.number) \(.most_recent_instance.location.path)"')
  # An alert stays open until the next scan, so a closed issue counts too. A
  # stranger's issue does not.
  known=$(gh issue list --state all --limit 1000 --json author,body,labels \
    --jq '.[] | select(.author.is_bot or any(.labels[]; .name == "ready")) | .body' | linked)

  for branch in $(branches); do
    if ! grep -q "^$branch " <<< "$open"; then gh api -X DELETE "repos/$repo/git/refs/heads/autofix/alert-$branch"; fi
  done

  while read -r number path; do
    if [ -z "$number" ] || grep -qx "$number" <<< "$known"; then continue; fi
    # Agents may not change .github/, so those alerts are for the product owner.
    labels=(--label bug)
    if [[ $path != .github/* ]]; then labels+=(--label ready); fi
    gh issue create --title "Security: code scanning alert $number" "${labels[@]}" \
      --body "Code scanning found a possible security hole on main. Its details are in the [alert]($link/$number), which only people with write access can open, because issues are public." < /dev/null
  done <<< "$open"
}

fix() {
  local issue number branch status
  issue=$("$here/issue.sh" "$1")
  if [ -z "$issue" ]; then return; fi
  for number in $(linked < "$issue"); do
    branch=autofix/alert-$number
    if [ "$(gh api "$api/$number" --jq .state)" != open ] || grep -qx "$number" <<< "$(branches)"; then continue; fi
    # GitHub cannot fix every kind of alert. The agent's own fix does not need it.
    if ! status=$(gh api -X POST "$api/$number/autofix" --jq .status); then continue; fi
    for _ in {1..24}; do
      if [ "$status" != pending ]; then break; fi
      sleep 5
      status=$(gh api "$api/$number/autofix" --jq .status)
    done
    echo "GitHub's fix of alert $number: $status."
    if [ "$status" != success ]; then continue; fi
    gh api "repos/$repo/git/refs" -f ref="refs/heads/$branch" -f sha="$(gh api "repos/$repo/commits/main" --jq .sha)" --silent
    if ! gh api "$api/$number/autofix/commits" -f target_ref="refs/heads/$branch" -f message="fix: code scanning alert $number" --silent; then
      gh api -X DELETE "repos/$repo/git/refs/heads/$branch"
    fi
  done
}

add() {
  local issue number fixes
  issue=$("$here/issue.sh" "$1")
  if [ -z "$issue" ]; then return; fi
  fixes=$(branches)
  for number in $(linked < "$issue"); do
    # shellcheck disable=SC2016
    gh api "$api/$number" --jq '"\n## Code scanning alert \(.number), \(.state)\n\n\(.rule.description) (`\(.rule.id)`), "
      + (.most_recent_instance | "`\(.location.path)` line \(.location.start_line) at \(.commit_sha):\n\n\(.message.text)")' >> "$issue"
    if grep -qx "$number" <<< "$fixes"; then
      # shellcheck disable=SC2016
      printf '\nGitHub'\''s own fix is the last commit of the branch `origin/autofix/alert-%s`. Do not look at it before your own fix is committed.\n' "$number" >> "$issue"
    fi
  done
}

case $command in
  file) file ;;
  fix | add) "$command" "${2:?usage: alerts.sh $command <dir>}" ;;
  *) echo "Unknown command: $command" >&2 && exit 1 ;;
esac

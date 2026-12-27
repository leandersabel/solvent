#!/bin/sh
# Usage: state.sh <dir>
# Writes what a build run has to react to into <dir>/state.md, with the logs of
# failed runs beside it. <dir>/branches lists the change branches.
set -eu

dir=${1:?usage: state.sh <dir>}
repo=${GH_REPO:?}
export repo
mkdir -p "$dir"

runs() { # <workflow> <branch> <jq over the finished runs, newest first>
  gh api --method GET "repos/$repo/actions/workflows/$1/runs" -f branch="$2" -f status=completed -F per_page=100 \
    --jq "[.workflow_runs[] | select(.head_repository.full_name == env.repo)] | $3"
}

gh api "repos/$repo/git/matching-refs/heads/change/" --jq '.[] | .ref + " " + .object.sha' > "$dir/branches"

{
  echo "# State"
  echo
  failed=$(runs main.yml main 'map(.conclusion == "failure") | index(false) // length')
  echo "- main: $failed failed runs in a row."
  if [ "$failed" -gt 0 ]; then
    gh run view "$(runs main.yml main '.[0].id')" --log-failed > "$dir/main.log"
    echo "  Log: $dir/main.log"
  fi
} > "$dir/state.md"

gh pr list --author app/claude --state open --json number,headRefName,isCrossRepository,autoMergeRequest \
  --jq '.[] | select((.isCrossRepository | not) and (.headRefName | startswith("change/"))) | "\(.number) \(.headRefName) \(if .autoMergeRequest then "on" else "off" end)"' \
  > "$dir/pulls"

while read -r number branch merge; do
  failed=$(runs check.yml "$branch" 'map(select(.conclusion == "failure")) | length')
  latest=$(runs check.yml "$branch" '.[0] | select(.conclusion == "failure") | .id')
  echo "- Pull request $number, branch $branch: latest checks $([ -n "$latest" ] && echo failed || echo "not failed"), $failed failed rounds, auto-merge $merge."
  if [ -n "$latest" ]; then
    gh run view "$latest" --log-failed > "$dir/$number.log" < /dev/null
    echo "  Log: $dir/$number.log"
  fi
done < "$dir/pulls" >> "$dir/state.md"

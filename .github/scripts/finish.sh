#!/bin/bash
# Usage: finish.sh <dir>
# Decides what follows a build run: the next run, a message to the product
# owner, or nothing until the next event. Writes the new state into <dir>.
#   JOB       what the session was told to do, empty if there was nothing to do
#   PROGRESS  hash of `progress` before the session
#   ENDED     `true` if the session came to an end by itself
#   MESSAGE   its closing message
#   ASSIGNED  `success` if the state could be read at the start
set -euo pipefail

dir=${1:?usage: finish.sh <dir>}
here=$(cd "$(dirname "$0")" && pwd)
run_url=${GITHUB_SERVER_URL:-https://github.com}/${GH_REPO:?}/actions/runs/${GITHUB_RUN_ID:-}

"$here/state.sh" "$dir"
same=false
if [ "$(sha256sum < "$dir/progress")" = "${PROGRESS:-}" ]; then same=true; fi

if [ "${ASSIGNED:-}" != success ] || { [ -n "${JOB:-}" ] && [ "${ENDED:-}" != true ] && [ "$same" = true ]; }; then
  echo "The session crashed and changed nothing."
  # This run is not finished, so it is not among them. Replaced runs count as cancelled.
  earlier=$(gh api --method GET "repos/$GH_REPO/actions/workflows/build.yml/runs" -f status=completed -F per_page=20 \
    --jq '[.workflow_runs[] | select(.conclusion != "cancelled") | .conclusion != "success"] | index(false) // length')
  if [ "$earlier" -lt 2 ]; then
    gh workflow run build.yml
  else
    "$here/notice.sh" open build <<EOF
The build sessions crash before they achieve anything, at least three times in a row. An expired login or a used-up usage limit are common causes.

The [last run]($run_url) shows the error. The build tries again a few times a day, and this issue closes when it works. To try again right away, run the \`build\` workflow.
EOF
  fi
  exit 1
fi

if [ -n "${JOB:-}" ]; then "$here/notice.sh" close build; fi

# After giving up, the product owner is always asked, whatever the session did.
# Otherwise the same attempt would start over.
if [ -n "${JOB:-}" ] && { [ "$same" = true ] || [[ $JOB = "give up "* ]]; }; then
  echo "The product owner has to help."
  {
    echo "The agent stopped without a result. This is its closing message:"
    echo
    printf '%s\n' "${MESSAGE:-It left none.}" | sed 's/^/> /'
    echo
    echo "It continues after your next comment here. [Run]($run_url)"
  } > "$dir/report.md"
  issue=
  number=${JOB##* }
  case $JOB in
    "build issue "*) issue=$number ;;
    *"pull request "*)
      read -r branch open <<< "$(gh pr view "$number" --json headRefName,state --jq '"\(.headRefName) \(.state)"')"
      if [[ $branch =~ ^change/issue-([0-9]+)(-|$) ]]; then issue=${BASH_REMATCH[1]}; fi
      # The branch stays, and the next attempt opens a new pull request.
      if [ "$open" = OPEN ]; then gh pr close "$number"; fi
      ;;
  esac
  if [ -z "$issue" ]; then
    "$here/notice.sh" open main < "$dir/report.md"
  else
    # An agent that changed something explained itself on the issue.
    if [ "$same" = true ]; then gh issue comment "$issue" --body-file "$dir/report.md"; fi
    gh issue edit "$issue" --add-label "help wanted"
  fi
  "$here/state.sh" "$dir"
fi

failed=$(cat "$dir/main")
if [ "$failed" = 0 ]; then
  "$here/notice.sh" close main
elif [ "$failed" -ge 3 ]; then
  "$here/notice.sh" open main <<EOF
The checks of \`main\` failed at least three times in a row, and the agents could not fix them. The log of the latest failed run of the \`main\` workflow shows the error.

An agent continues after your next comment here.
EOF
fi

if [ -s "$dir/job" ]; then
  echo "Next: $(cat "$dir/job")."
  gh workflow run build.yml
else
  echo "Nothing to do until the next event."
fi

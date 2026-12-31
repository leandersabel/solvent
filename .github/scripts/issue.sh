#!/bin/sh
# Usage: issue.sh <dir>
# Prints the file in <dir> that holds the issue of a job, or nothing if the job
# has none.
#   JOB  what the session is told to do
set -eu

dir=${1:?usage: issue.sh <dir>}

case ${JOB:?} in
  "build issue "*) issue=${JOB##* } ;;
  "fix pull request "*) issue=$(sed -n "s|^${JOB##* } change/issue-\([0-9]*\).*|\1|p" "$dir/pulls") ;;
  *) issue= ;;
esac
if [ -f "$dir/issues/$issue.md" ]; then echo "$dir/issues/$issue.md"; fi

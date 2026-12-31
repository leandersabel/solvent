#!/bin/sh
# Usage: advisory.sh <dir>
# Adds the private advisories that the issue of a job names to the file of that
# issue in <dir>. Fails if one cannot be read. Logs and artifacts are public, so
# only the job that runs the agent may call this, and it must not upload <dir>.
#   JOB             what the session is told to do
#   ADVISORY_TOKEN  may read the advisories of this repository
set -eu

dir=${1:?usage: advisory.sh <dir>}
repo=${GH_REPO:?}

case ${JOB:?} in
  "build issue "*) issue=${JOB##* } ;;
  "fix pull request "*) issue=$(sed -n "s|^${JOB##* } change/issue-\([0-9]*\).*|\1|p" "$dir/pulls") ;;
  *) issue= ;;
esac
file=$dir/issues/$issue.md
if [ ! -f "$file" ]; then exit 0; fi

grep -oE 'GHSA(-[0-9a-z]{4}){3}' "$file" | sort -u | while read -r id; do
  # Anyone can report a hole. The product owner accepts a report by making it a draft.
  text=$(GH_TOKEN=${ADVISORY_TOKEN:?} gh api "repos/$repo/security-advisories/$id" \
    --jq 'select(.state == "draft" or .state == "published") | "\(.summary)\n\n\(.description)"' < /dev/null)
  if [ -z "$text" ]; then exit 1; fi
  printf '\n## Private advisory %s\n\n%s\n' "$id" "$text" >> "$file"
done

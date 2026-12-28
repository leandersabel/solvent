#!/bin/sh
# Usage: notice.sh find|open|close main|build
# An issue that tells the product owner what no other issue is about: `main`
# keeps failing, or the build sessions do. `find` prints its number, `open`
# reads its text from standard input and does nothing if there already is one.
set -eu
: "${GH_REPO:?}"

case ${2:?} in
  # `ready` lets an agent continue once the product owner answered.
  main) title="The checks of main keep failing" labels="bug,ready,help wanted" ;;
  build) title="The build has stopped" labels="help wanted" ;;
  *) echo "Unknown notice: $2" >&2 && exit 1 ;;
esac
export title
# Only a bot's issue counts, so nobody else can silence a notice with its title.
number=$(gh issue list --state open --app github-actions --limit 100 --json number,title \
  --jq 'map(select(.title == env.title)) | .[0].number // empty')

case ${1:?} in
  find) echo "$number" ;;
  open)
    if [ -z "$number" ]; then
      url=$(gh issue create --title "$title" --label "$labels" --body-file -)
      # Only a person can be assigned, and an organization may own the repository.
      gh issue edit "$url" --add-assignee "${GH_REPO%/*}" || echo "Could not assign the owner."
    fi
    ;;
  close) if [ -n "$number" ]; then gh issue close "$number" --comment "This works again."; fi ;;
  *) echo "Unknown command: $1" >&2 && exit 1 ;;
esac

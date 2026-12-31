#!/bin/sh
# Usage: newest.sh
# Prints the newest build as "<version> <commit> <draft|candidate|released> <created>",
# or nothing if there is none. A build is a GitHub release: a draft until it
# becomes a candidate. The release's own date is that of its commit, so the
# date comes from its files. Seeing drafts takes a token that may write contents.
# Fails if the newest build was not made from main, because anyone who may push
# can make a release.
set -eu
newest=$(gh api --paginate "repos/${GH_REPO:?}/releases?per_page=100" --jq '.[]' | jq -rs '
  map(select(.tag_name | test("^[0-9]{4}\\.[0-9]+\\.[0-9]+$")))
  | max_by(.tag_name | split(".") | map(tonumber)) | select(.)
  | "\(.tag_name) \(.target_commitish) \(if .draft then "draft" elif .prerelease then "candidate" else "released" end) \([.assets[].created_at] | min)"')
if [ -z "$newest" ]; then exit 0; fi
commit=$(echo "$newest" | cut -d' ' -f2)
case $(gh api "repos/$GH_REPO/compare/main...$commit" --jq .status) in
  behind | identical) echo "$newest" ;;
  *) echo "The newest build was not made from main: $newest" >&2 && exit 1 ;;
esac

#!/bin/sh
# Usage: trusted.sh <login>
# Succeeds if the account may write to the repository. Trust follows GitHub
# permissions, so nobody is named here.
set -eu
case $(gh api "repos/${GH_REPO:?}/collaborators/${1:?}/permission" --jq .permission 2> /dev/null) in
  admin | write) ;;
  *) exit 1 ;;
esac

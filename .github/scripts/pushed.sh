#!/bin/bash
# Usage: pushed.sh < <input of a Stop hook>
# Sends an agent back once when it ends its turn with work that is not on
# GitHub, because that work is lost with the machine.
set -euo pipefail

if jq -e .stop_hook_active > /dev/null; then exit 0; fi
cd "$CLAUDE_PROJECT_DIR"

commits=$(git log --branches --not --remotes --format='%h %s')
files=$(git status --porcelain --untracked-files=no)
if [ -z "$commits$files" ]; then exit 0; fi

{
  echo "This work is not on GitHub and is lost when you end your turn:"
  printf '%s\n' "$commits" "$files" | sed '/^$/d'
  echo "Commit and push what belongs to your job. Then end your turn with your closing message again."
} >&2
exit 2

#!/usr/bin/env bash
# Commits one TDD cycle as two commits, verifying each step:
#   1. RED:   hides the new source code, runs the tests, requires a failure,
#             then commits only the tests.
#   2. GREEN: restores the source code, runs the tests, requires a pass,
#             then commits the code.
# Usage: backend/scripts/tdd-cycle.sh "<red commit message>" "<green commit message>"
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

RED_MSG="$1"
GREEN_MSG="$2"
TRAILER=$'\n\n\nCo-authored-by: Claude <noreply@anthropic.com>'
LOG_DIR="$(mktemp -d)"

if git diff --quiet -- backend/src && [ -z "$(git ls-files --others --exclude-standard backend/src)" ]; then
  echo "No source changes found in backend/src"; exit 1
fi

echo "▶ RED: running tests WITHOUT the new code..."
git stash push --include-untracked --quiet -- backend/src
if (cd backend && npm test >"$LOG_DIR/red.log" 2>&1); then
  git stash pop --quiet
  echo "✖ Tests passed without the new code, so this is not a valid red. Nothing committed."
  exit 1
fi
grep -E "^\s+● " "$LOG_DIR/red.log" | sed 's/^ *//' | sort -u | head -40 || true
grep -E "^Tests:" "$LOG_DIR/red.log"
git add backend/tests
git commit --quiet -m "${RED_MSG}${TRAILER}"
echo "✔ Red committed"

git stash pop --quiet
echo "▶ GREEN: running tests WITH the new code..."
if ! (cd backend && npm test >"$LOG_DIR/green.log" 2>&1); then
  tail -80 "$LOG_DIR/green.log"
  echo "✖ Green failed. Code left uncommitted; paste the output above to Claude."
  exit 1
fi
grep -E "^Tests:" "$LOG_DIR/green.log"
git add -A backend
git commit --quiet -m "${GREEN_MSG}${TRAILER}"
echo "✔ Green committed"
git log --oneline -3

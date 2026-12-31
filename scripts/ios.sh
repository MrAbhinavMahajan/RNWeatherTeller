#!/bin/bash
# Runs the app on iOS from a known state: no old Metro server, and complete packages.
#   yarn ios           repairs and runs
#   yarn ios --clean   deletes all generated files first
#   other options go to `expo run:ios`, for example: yarn ios --device
set -euo pipefail
cd "$(dirname "$0")/.."

# Expo reuses a server that already runs for this project, also after its packages changed.
for pid in $(lsof -t -nP -iTCP:8081 -sTCP:LISTEN || true); do
  folder=$(lsof -a -p "$pid" -d cwd -Fn | sed -n 's/^n//p')
  if [ "$folder" != "$(pwd -P)" ]; then
    echo "Port 8081 is in use by another program: pid $pid in $folder. Stop it, then try again." >&2
    exit 1
  fi
  echo "Stopping the old Metro server (pid $pid)"
  kill -9 "$pid"
done

if [ "${1:-}" = "--clean" ]; then
  shift
  echo "Deleting generated files"
  # Moves first: a delete that stops halfway leaves a folder that looks complete to Yarn.
  trash=$(mktemp -d)
  for folder in node_modules ios .expo; do
    if [ -e "$folder" ]; then mv "$folder" "$trash/"; fi
  done
  rm -rf "$trash" "${TMPDIR:-/tmp}"/metro-* || echo "Some old files stay in $trash"
fi
# npm's files break the Yarn packages.
rm -f package-lock.json

# --check-files also restores packages that were deleted by hand.
yarn install --frozen-lockfile --check-files
exec node_modules/.bin/expo run:ios "$@"

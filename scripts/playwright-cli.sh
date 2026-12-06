#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cli="$repo_root/node_modules/.bin/playwright-cli"

if [[ ! -x "$cli" ]]; then
  echo "Playwright CLI is not installed. Run npm install first." >&2
  exit 1
fi

exec "$cli" "$@"

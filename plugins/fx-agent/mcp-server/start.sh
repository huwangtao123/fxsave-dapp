#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"

if [ ! -f "$ROOT/dist/index.js" ]; then
  echo "fx-agent mcp-server is scaffolded but not built yet." >&2
  echo "Run: cd $ROOT && npm install && npm run build" >&2
  exit 1
fi

exec node "$ROOT/dist/index.js"

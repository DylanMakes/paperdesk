#!/bin/sh
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Install Node.js 20 or newer, then run this launcher again."
  read -r answer
  exit 1
fi
(sleep 1; open "http://127.0.0.1:${PORT:-4173}") &
exec node server.mjs

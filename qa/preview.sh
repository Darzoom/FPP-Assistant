#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
if [ -x "$HOME/.local/node22/bin/node" ]; then
  NODE="$HOME/.local/node22/bin/node"
elif command -v node >/dev/null 2>&1; then
  NODE="$(command -v node)"
else
  echo "Node.js 22 or newer is required." >&2
  exit 1
fi
"$NODE" -e 'if(Number(process.versions.node.split(".")[0])<22){console.error("Node.js 22 or newer is required");process.exit(1)}'
echo "Preview revision: $(git rev-parse --short HEAD)"
echo "Local simulator only. No production FPP connection."
exec "$NODE" qa/server.js

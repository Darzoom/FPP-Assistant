#!/usr/bin/env bash
set -u
cd "$(dirname "$0")/.." || exit 1
echo "FPP Assistant local preview — revision $(git rev-parse --short HEAD)"
echo "No connection to production FPP."
if [ -x "$HOME/.local/node22/bin/node" ]; then
  NODE="$HOME/.local/node22/bin/node"
elif command -v node >/dev/null 2>&1; then
  NODE="$(command -v node)"
else
  echo "Cannot find Node.js. Expected ~/.local/node22/bin/node or node on PATH." >&2
  exit 1
fi
echo "Checking Node.js at: $NODE"
"$NODE" -e 'console.log("Detected Node.js "+process.version);if(Number(process.versions.node.split(".")[0])<22){console.error("Node.js 22 or newer is required");process.exitCode=1}'
status=$?
if [ "$status" -ne 0 ]; then
  echo "Node.js compatibility check failed (exit $status). Run: bash -x qa/preview.sh" >&2
  exit "$status"
fi
echo "Starting http://127.0.0.1:8765 ..."
"$NODE" qa/server.js
status=$?
echo "Preview server exited (status $status). Run: bash -x qa/preview.sh for details." >&2
exit "$status"

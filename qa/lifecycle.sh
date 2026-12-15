#!/bin/bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
mkdir config
printf 'fixture\n' > config/settings
before="$(find . -type f -exec sha256sum {} + | sort)"
for hook in fpp_install fpp_install fpp_uninstall fpp_uninstall; do
  bash "$root/scripts/$hook.sh"
  test "$before" = "$(find . -type f -exec sha256sum {} + | sort)"
done
echo 'Repeated no-op lifecycle hooks preserve fixture files'

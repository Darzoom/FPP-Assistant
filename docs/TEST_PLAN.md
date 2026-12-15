# Test plan
Run from repository root:
```sh
node --check assistant.js && node --check discovery.js && node tests.js
php -l assistant.php && php -l menu.inc
python3 -m json.tool pluginInfo.json
bash -n scripts/fpp_install.sh && bash -n scripts/fpp_uninstall.sh
npm install --no-save --package-lock=false @playwright/test@1.51.1
npx playwright install chromium
npx playwright test
```
CI pins Ubuntu 24.04 and installs Chromium dependencies; see .github/workflows/checks.yml for upstream schema validation. Browser fixtures bind only to loopback; do not substitute a production host.
Historical baseline: 22 unit assertions and 23 browser cases; workflow for a031e975 passed. Current suite includes platform selection, privacy, timing and progressive disclosure; see TRACEABILITY.md. Review actual CI results after every change.
Acceptance: verify native menu, installation/uninstallation, supported FPP versions, live API response shapes, Player/Remote modes and representative hardware in an owner-approved safe environment. Production read-only permission does not authorize installation or acceptance testing. Document expected/actual results and defects. Owner approves release.

Timing baseline: five consecutive isolated diagnostic collections, report min/median/max milliseconds; not native hardware latency or a comparative speedup claim.

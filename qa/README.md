# Isolated FPP simulation

Production FPPGarage is protected. Do not connect, install, query, restart or modify it for QA during show season.

This development-only Node HTTP server binds to 127.0.0.1, serves the actual assistant JavaScript and PHP markup with script tags substituted, and returns synthetic API fixtures. No forwarding, physical controller discovery, or production credentials. Browser tests block requests to other origins. Addresses use documentation ranges except the intentional link-local case.

Run from a clean checkout:
- npm install --no-save --package-lock=false @playwright/test@1.51.1
- npx playwright install chromium
- npx playwright test

For manual testing run node qa/server.js and visit http://127.0.0.1:8765. Default scenario is healthy; browser tests select scenarios with a cookie.

Fixtures are synthetic, partially aligned to FPP source commit 83019784e; no live responses captured. The simulator does not emulate FPP PHP wrapping, Bootstrap themes, actual playback, audio, MultiSync or controller behavior. Empty sequence inventory is tested as API availability only. Real hardware acceptance and official listing checks remain mandatory. QA tooling is not a runtime dependency.

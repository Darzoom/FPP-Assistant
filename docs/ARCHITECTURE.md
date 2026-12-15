# Architecture
FPP hosts assistant.php, which embeds discovery.js and assistant.js. The latter implements the guided UI, same-origin requests, cancellation, timeouts and local JSON report downloads. discovery.js contains pure network/inventory/diagnostic functions shared with Node tests.
Reviewed API paths: /api/system/status, /api/network/interface, /api/fppd/multiSyncSystems, /api/sequence. Baseline FPP source commit 83019784e; live response acceptance pending. No active scan or remote polling.
qa/server.js serves a loopback-only synthetic environment; qa/fixtures.js defines scenarios; qa/browser.spec.js exercises the UI. GitHub Actions runs syntax, unit, metadata schema and browser tests.
No AI provider is a runtime dependency. AI-specific contributor instructions are optional adapters only. Node and Playwright are development dependencies, not FPP runtime dependencies.

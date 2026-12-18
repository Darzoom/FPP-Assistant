# Architecture
FPP hosts assistant.php, which embeds discovery.js and assistant.js. The latter implements the guided UI, same-origin requests, cancellation, timeouts and local JSON report downloads. The diagnostic batch dispatches at most three reads concurrently, prioritizes hardware/status/network, queues only the applicable pixel endpoint once hardware is reported, and stops queued work on navigation; per-request timeout starts at dispatch. discovery.js contains pure network/inventory/diagnostic functions shared with Node tests.
Reviewed API paths: /api/system/status, /api/network/interface, /api/fppd/multiSyncSystems, /api/sequence. Baseline FPP source commit 83019784e; live response acceptance pending. No active scan or remote polling.
qa/server.js serves a loopback-only synthetic environment; qa/fixtures.js defines scenarios; qa/browser.spec.js exercises the UI. GitHub Actions runs syntax, unit, metadata schema and browser tests.
No AI provider is a runtime dependency. AI-specific contributor instructions are optional adapters only. Node and Playwright are development dependencies, not FPP runtime dependencies.

## Native integration inventory
Current local reads also include /api/network/gateway, /api/network/dns, /api/channel/output/universeOutputs, /api/settings/MultiSyncRemotes, /api/settings/MultiSyncEnabled, /api/channel/output/co-bbbStrings, /api/channel/output/co-pixelStrings, /api/system/info?simple=1. Optional explicit cape reads: /api/cape/strings and safe listed key. See NATIVE_FIRST_REVIEW.md for maintenance risks and dispositions. No upstream runtime dependency.

## Optional same-computer xLights pilot
One explicitly initiated POST to the fixed loopback xLights Automation endpoint and allowlisted read-only getControllers command. No arbitrary URL or command, edit session, cookies, redirects, background polling, remote scan, persistence or report inclusion. Bounded timeout and response size; native FPP evidence is reused. Caller-only Helper does not make this request. Browser security compatibility remains a live acceptance gate; see XLIGHTS_INTEGRATION.md.

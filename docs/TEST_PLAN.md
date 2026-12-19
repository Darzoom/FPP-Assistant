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

## Resolution-first acceptance
For each of the seven supported symptoms in native Diagnostics and verbal Helper, verify that a safe reported symptom retest can be recorded on the first suggested check; an immediate report is available without filling any observations or cause/action fields. Continue through remaining checks without recording observations; unknowns must stay unknown and a successful retest must be cleared when continuing or revising evidence. Verify that optional observation/closure controls, full native reference and all actionable findings remain accessible, and evidence withdrawal downgrades a reported confirmed cause. Confirm caller mode performs zero API requests, no settings change, and reports remain redacted and local. On the bench, never claim a real output success without actual safe physical testing; use explicit synthetic workflow tests for simulated outcomes.

For structured current-check guidance, validate each workflow step has nonempty action, location and rationale and rejects malformed knowledge. Browser tests cover the three labels on every step in both audiences, reopening/closing selected-situation context, supported native pixel path and external-controller distinction. Confirm source-linked navigation with an actual FPP 10.6 spare device; missing hardware-specific pages must not prompt configuration changes. Retain early-report, redaction, safe retest and no-write/no-verbal-read regressions.

Validate all 27 context plans, exact profile coverage, nonempty resolved check fields, invalid/out-of-range shared references, unique guidance keys and no generic fallback for a known context. Exercise each of 20 specific contexts in native and verbal UI: check all three displayed fields, verify native immediate report uses resolved plan, proceed in verbal mode without entering observations and verify caller report includes exactly the resolved check text with unknown results and no FPP requests; retain default seven scenarios and other regressions. Native spare-device review should exercise representative local pixel and streamed-data guidance without asserting real output verification on an unconnected bench.

## Beginner progressive disclosure
Check that an in-progress read-only collection does not display the entire troubleshooting plan; the optional reference retains every resolved check after collection. On the native symptom path, the current action precedes all device review/unknown findings; unrelated review findings stay visible after a reported resolution. Each focused and setup comparison retains its state and reason; review/unknown next actions are visible, evidence and verification are closed by default and expand to the original fields and source. Compare rendered states and text to the complete downloaded reports. The occurrence-pattern question is optional on native audio/freeze paths; explicitly chosen patterns survive retry and report import/export semantics, and default uncertainty does not imply a test. Retain all existing read-only, no-verbal-read, cancellation, privacy and Helper regressions. The existing manual-only guidance is not redesigned by this change. Do not claim native operational acceptance from browser fixtures.

## Candidate consolidation acceptance
Verify the three home goals, no automatic API reads on navigation, explicit local configuration review, all four manual native guides one current check at a time, previous/next boundaries, optional full reference/occurrence pattern, report completeness and retest reset. Check the verbal manual list remains visible and caller-only (zero API reads). Run the entire regression suite once against the frozen runtime. After green CI, use one consolidated spare-device smoke: install with previous plugin retained, verify native menu/dashboard, guided setup, an ordinary native symptom, a manual-only case, a verbal Helper case and redacted report, compare pre/post configuration checksums, then verify rollback/removal as applicable. Do not require repeated full native walkthroughs for presentation-only changes. Remaining platform/version, actual Plugin Manager lifecycle, hardware and independent review gates are documented separately; limit any pilot to validated scope. Reassess FPP compatibility against released versions before the next show season. No production deployment.

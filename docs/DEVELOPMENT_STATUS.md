# Development status
Version 0.2.1-dev; branch feature/fpp-compliance. Main remains the earlier release.
Last verified passing baseline: a031e975e92201eb95784bed090baeab326ee9c8, GitHub Actions run 49575727218. 22 unit assertions and 23 browser cases defined. Ubuntu runner pinned to 24.04 after Playwright incompatibility.
Implemented: passive discovery, four-question setup wizard, seven symptom paths, redacted reports, bounded requests, initial reported-data diagnostic rules, source-aligned API paths, upstream metadata schema check.
Open: live API acceptance, native FPP integration/menu and install/uninstall verification, full compliance review, richer diagnostics and independent review. No hardware acceptance completed. FPPGarage is protected; only limited owner-approved read-only inspection is allowed.
Next: verify CI for portability documentation; then source-verify gateway and DNS contracts and add isolated regression coverage. Update this file on each substantive development cycle.

## Latest cycle
Packaging metadata corrected on main and preview; preview workflow 49578044028 passed. Added saved gateway/DNS diagnostics using source commit 83019784e GET contracts, 8 unit assertions and one browser/redaction case (30 assertions, 24 browser cases defined). Added repeated no-op install/uninstall hook fixture check. These checks do not emulate FPP Plugin Manager, actual routing, DHCP DNS, or hardware. New CI results pending. Next: verify CI, then MultiSync and controller configuration. Actual install/upgrade/uninstall acceptance remains deferred.

## Interface and MultiSync cycle
Previous run 49580921912 verified 30/30 assertions and 24/24 browser cases, lifecycle and schema passed. Source revision 83019784e common.php/networkconfig.php/multisync.php confirms saved config PROTO/ADDRESS/NETMASK and fppModeString master/remote/bridge. Added saved-vs-active static checks, DHCP address and possible route conflict findings, manual DNS guidance, selected connection comparison (interface naming heuristic), and reported FPP role counts. Counts are records, not unique devices or configured sync targets. 40 assertions and 25 browser cases defined; CI pending. No production requests. Next: inspect actual MultiSync target configuration and controller/channel outputs.

## Network output and target cycle
Prior workflow 49581554274 completed successfully. Added local GET universeOutputs, MultiSyncRemotes and MultiSyncEnabled reads based on pinned FPP source 83019784e; no remote query parameters. Checks cover enabled/inactive network output records, range arithmetic, overlap/gap informational findings, saved sync enable state and direct IPv4 targets absent from reported inventory. No protocol-specific or physical pixel-port validation yet. 50 unit assertions and 26 browser cases defined; latest CI pending. No production access. Next: source-verify protocol identifiers and hardware output schemas before adding port/pixel validation.

## Protocol and direct pixel cycle
Prior run 49582423733 passed. Pinned FPP source multisync.php confirms protocol identifiers 0–9; co-pixelStrings.php confirms co-bbbStrings/co-pixelStrings GET paths, zero-based virtual string start, groupCount and colorOrder channel arithmetic, A–F virtual strings. Added protocol counts, unicast subnet comparison, configured pixel and summed channel totals. No physical count, capacity, wire timing, actual controller model or reachability claims. Both local pixel files are read; if stale configurations coexist totals may include both, so platform selection remains a follow-up. 60 assertions and 27 browser cases defined; CI pending. No production requests.

## Hardware and port comparison cycle
Prior run 49583197650 passed. Added local GET /api/system/info?simple=1 (source 83019784e SystemGetInfo and GetSystemInfoJsonInternal), platform-specific pixel file selection, local platform/variant/cape display, one-based configured port index and virtual-string channel ranges, expected pixel comparison. Unknown platforms do not combine files; platform name matching is conservative and needs hardware acceptance. Both files still fetched but only selected file analyzed. Port details and entered counts excluded from support report. 70 assertions and 28 browser cases defined; CI pending. No xLights import or capacity validation yet; no production requests.

## xLights comparison preview
Added browser-only file selection for xlights_networks.xml, bounded to 5 MiB, rejecting DTD/entity declarations and malformed XML. Recognizes only Networks/Controller Type=Ethernet IP attributes and compares unique IPv4 addresses against enabled FPP unicast destinations. Synthetic schema assumption: upstream xLights source retrieval failed, real exported file validation required. No model/port/protocol/channel comparison yet. No uploads, report inclusion or writes. 75 unit assertions and 29 browser cases defined; CI pending. Previous hardware run 49583954328 was still running when checked. No production access.

## Real XML schema review
Reviewed owner-supplied network and layout XML locally, without committing original data. Confirmed Networks/Controller attributes and xrgb/models/model/ControllerConnection structure, ActiveState xLights Only and Active, CustomModelCompressed node-coordinate triples. Excluded xLights Only/Inactive from expected network destinations. Added local layout inventory by explicitly selected controller name and port, conservative contiguous custom RGB node counts, conditional comparison with local FPP port totals. No automatic controller identity matching, multi-string/receiver allocation or non-custom node count resolution. Synthetic browser regression added (30 cases); CI pending. No production requests.

## Controller-specific diagnostic guidance
Owner clarified that xLights Only is the expected state for Kulp controllers in normal FPP-based show architecture. Do not flag this state or absence from local network destinations as a fault. Continue validating local pixel outputs and model assignments; review MultiSync presence only for intended remotes. Active live-data configurations require architecture review, not automatic rejection. Existing state exclusion already handles xLights Only; vendor-specific guidance remains to be implemented and tested.

## Vendor-aware guidance cycle
Added explicit Kulp xLights Only informational guidance and review for other active states, with inactive exclusion. Falcon, HinksPix/HolidayCoro and WLED guidance is conditional on intended architecture, not a model compatibility database. Unknown vendors remain unknown; uses Vendor attribute, not controller name. Case-insensitive state exclusion. Local-only display, no report inclusion or writes. 83 assertions and 31 browser cases defined; CI pending. Prior workflow 49585464478 was in progress when checked. No production requests.

## Owner-approved feature freeze — 2026-12-15
Previous advanced validation workflow 49616834583 completed successfully (112 assertions and 36 browser cases defined). Owner approved applying three guiding questions and shifting to stabilization. AGENTS.md and ROADMAP.md updated; no runtime changes or feature removals. Next: feature inventory and risk-based code/UX review, then defect fixes and isolated acceptance. Actual FPP installation and hardware acceptance, real ControllerCaps files and licensing remain open. Production untouched.

## Beginner-first refinement
Owner emphasized closing FPP understanding gaps rather than introducing another learning burden. Documented beginner-first acceptance criteria and progressive disclosure in AGENTS.md and ROADMAP.md. Next inventory/UX review prioritizes simple goal-based paths, automatic evidence gathering and actionable explanations. No runtime changes or production access.

## Zoom Room Helper audience retained
Owner clarified separate helper option alongside beginner workflow. Updated contributor policy and roadmap to retain shared diagnostic engine, separate presentation, caller-guidance context and evidence provenance. Documentation only; helper UI and workflow acceptance pending. Feature freeze and production restrictions unchanged.

## Stabilization inventory
Reviewed current assistant.php, assistant.js and requirements; recorded feature disposition, observed UX gaps, caller/local evidence separation and proposed acceptance in docs/STABILIZATION_REVIEW.md. Documentation only. Next: implement audience entry points and progressive disclosure, preserving existing diagnostics. No production access.

## Audience UI stabilization
Added separate helper entry, verbal caller guidance using existing symptom rules without API requests, explicit caller-device path, and collapsed technical diagnostics/imports with visible next-step guidance and report button. Existing diagnostic engine unchanged. 112 assertions and 38 browser cases defined; CI pending. Setup question simplification, evidence-linked prioritization and discovery UX remain open. No production access.

## Owner clarification on diagnostic visibility
Comprehensive diagnostic analysis remains important for beginners. Updated policy and roadmap: surface additional actionable findings, prioritize rather than filter by symptom, collapse only technical evidence. Current collapsed diagnostic findings UI needs refinement in next stabilization change. Documentation only; no runtime or production changes.

## Comprehensive diagnostic visibility implementation
Existing review and unknown findings now visible outside collapsed technical details for all local diagnostic paths, regardless of symptom. Selected common findings have plain-language explanations and safe next steps; other findings retain original wording with helper-review guidance. Informational observations are separately expandable; counts are findings, not passes. No new probes. Added browser regression for unrelated gateway finding during music troubleshooting. CI and actual FPP acceptance pending; symptom-specific ranking and remaining explanation coverage still open. No production access.

## Native-first maintenance direction
Owner emphasized leveraging existing FPP features and repositories to minimize ongoing maintenance. Added native-first architectural policy and stabilization acceptance criteria. Existing source reuse and duplication require review; no runtime changes or production access in this step.

## Native-first review
Reviewed current source and selected upstream FPP/template files. Recorded reuse inventory and maintenance risks in docs/NATIVE_FIRST_REVIEW.md; synchronized architecture endpoint inventory. Recommend owner review of experimental ControllerCaps retention; no removal or runtime changes. Actual version compatibility and native lifecycle remain unverified. No production access.

## Native read contract consolidation
Centralized 12 existing diagnostic endpoints in assistant.js and enforce explicit GET-only allowlist, including bounded canonical cape keys. Existing cape callers still select listed keys. No new endpoints, no diagnostic changes. This is the first adapter refactor, not full schema normalization. CI pending; direct negative allowlist tests and version acceptance remain open. No production access.

## Architecture-aware diagnostic refinement
Suppress absent saved MultiSync target review when MultiSync explicitly disabled; retain inventory observations. Empty local sequence inventory is informational when user explicitly selects live-data receiver, otherwise review remains. Missing supported pixel configuration remains unknown, explicitly acknowledges panel and other output configurations. Added four unit assertions. No new panel checks or API calls. Previous run 49622617215 passed; latest CI pending. No production access.

## Hardware selection regression expansion
Previous CI run 49623998297 completed successfully. Added synthetic Raspberry Pi, unknown platform and unavailable hardware scenarios; assert exact request counts, selected endpoint and diagnostic output. Latest CI pending. No runtime changes or production access. Timing measurement and actual hardware acceptance remain open.

## Timing and report privacy
Hardware selection regression run 49624459960 passed. Added monotonic elapsed API collection time and per-request milliseconds to diagnostic support report; skipped reads have null duration. Discovery export restricts interface state to known labels. Added browser test for timing and absence of raw addresses, hostname and configuration keys. Latest CI pending. No measured comparative baseline yet; timings exclude subsequent rendering and are not real hardware performance evidence. No production access.

## Quality gate verification and latency refinement
Runs 49625712881, 49625916793, 49626169974 passed. Run 49625916793: 46 browser tests passed; isolated API collection samples 18,18,18,17,17 ms (median 18). Not native hardware latency. Fixed cape controls progressive disclosure in prior cycle. Start platform-specific read as soon as hardware response arrives, without waiting for unrelated requests; preserve generation cancellation and same request counts. Added cancellation browser case. Latest CI pending. No production access; independent review and native acceptance remain outstanding.

## Native API field validation — inventory role compatibility (2026-12-17)
Owner approved simulator baseline `16db0665703e9eac15376b80474ace8fdd59df5d`; CI run 50071616906 passed 105 browser tests and other gates. Owner-operated, limited read-only GET checks on FPP v10.x-master-3533-g26f2982d3: system status and network interface response formats recognized. MultiSync inventory envelope recognized, but its `player` role label was incorrectly omitted by our legacy `master`-only role check. An intentionally powered-off Remote remained in the reported inventory; presence alone does not prove current reachability or synchronization. Correct the role alias while preserving unknown-role handling, non-FPP exclusions and record-count semantics. Explicitly explain inventory limitations. Synthetic unit/browser regressions use invented documentation addresses; no production device identifiers, network addresses, raw API responses or sequence names are retained. Exact-build upstream source retrieval unavailable; compatibility evidence is the owner-reported API values, not an independently verified upstream contract. Native plugin installation, full live API acceptance and hardware acceptance remain pending. No production installation, network scans, service commands, changes, or new API endpoints. Re-run the owner-operated MultiSync test after CI; then continue remaining GET checks.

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

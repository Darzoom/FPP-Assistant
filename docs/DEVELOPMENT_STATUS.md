# Development status
Version 0.2.1-dev; branch feature/fpp-compliance. Main remains the earlier release.
Last verified passing baseline: a031e975e92201eb95784bed090baeab326ee9c8, GitHub Actions run 49575727218. 22 unit assertions and 23 browser cases defined. Ubuntu runner pinned to 24.04 after Playwright incompatibility.
Implemented: passive discovery, four-question setup wizard, seven symptom paths, redacted reports, bounded requests, initial reported-data diagnostic rules, source-aligned API paths, upstream metadata schema check.
Open: live API acceptance, native FPP integration/menu and install/uninstall verification, full compliance review, richer diagnostics and independent review. No hardware acceptance completed. FPPGarage is protected; only limited owner-approved read-only inspection is allowed.
Next: verify CI for portability documentation; then source-verify gateway and DNS contracts and add isolated regression coverage. Update this file on each substantive development cycle.

## Latest cycle
Packaging metadata corrected on main and preview; preview workflow 49578044028 passed. Added saved gateway/DNS diagnostics using source commit 83019784e GET contracts, 8 unit assertions and one browser/redaction case (30 assertions, 24 browser cases defined). Added repeated no-op install/uninstall hook fixture check. These checks do not emulate FPP Plugin Manager, actual routing, DHCP DNS, or hardware. New CI results pending. Next: verify CI, then MultiSync and controller configuration. Actual install/upgrade/uninstall acceptance remains deferred.

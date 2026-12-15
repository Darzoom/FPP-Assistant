# Compliance traceability

References: https://github.com/FalconChristmas/fpp-data and https://github.com/FalconChristmas/fpp-plugin-Template

| Finding | Implementation | Verification / status |
| --- | --- | --- |
| FPP-001 License | GPL-2.0-only LICENSE added | Owner approved; official review pending |
| FPP-002 Metadata | pluginInfo.json, actual repo URL/name | Four required fields corrected; upstream schema CI added, result pending |
| FPP-003 Privacy | Manifest and README | Official privacy review pending |
| FPP-004 UI | assistant.php, menu.inc | Template menu convention and Bootstrap buttons implemented; CSP, mobile and theme testing pending |
| FPP-005 Error handling | assistant.js, discovery.js | CI and browser tests pending |
| FPP-006 Diagnostic coverage | tests.js | Fixture checks only; live API and symptom rules pending |
| FPP-007 Documentation | README, changelog, this matrix | Review pending |

Release gate: verify current stable and nightly FPP on spare Pi and BeagleBone hardware; confirm install/uninstall, script modes, no settings writes, no show interruption, report redaction, and official submission checks. Do not install on an active show controller. No official compliance claim.

## Protected production constraint
No access to FPPGarage for QA during show season. Use the isolated simulator in qa/ and CI. Browser tests are synthetic and do not certify live FPP API compatibility. Hardware acceptance remains deferred until the owner authorizes a safe test window.

## Reported-data diagnostic rules
Source baseline: FalconChristmas/fpp commit 83019784e, system.php, network.php, sequence.php and common.php. System status, selected role, local IPv4, MultiSync inventory and sequence counts are evaluated without configuration writes. Synthetic fixtures are not live acceptance evidence. Production device access is limited to owner-approved read-only inspection; no live API calls performed in this change.

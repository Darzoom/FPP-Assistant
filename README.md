# FPP Setup & Troubleshooting Assistant — 0.2.1 development preview

Target: FPP 10.4. Limited owner-operated read-only API response checks on FPP 10.x master and a 10.6 Remote; full native plugin and hardware acceptance pending. No settings writes, service restarts, shell commands from UI, external requests or telemetry. Troubleshooting validates native response envelopes and evaluates reported daemon, network, MultiSync, sequence and supported output configuration. Discovery evaluates local IPv4 addresses, interface state, overlapping subnets and reported Wi-Fi signal. Remote inventory is best effort and not a live scan; a retained record does not prove current reachability or synchronization. Both legacy master and modern player inventory role labels are recognized. The documented FPP 10.6 no-saved-value responses for outgoing MultiSync settings are distinguished from explicit disabled values and unsupported responses. Missing outgoing settings may be intentional on a Remote and do not establish incoming synchronization; a missing network output configuration remains unverified and may be intentional when network outputs are not required. Pixel string group counts of zero or one are ungrouped; incomplete configuration totals are not reported as a known zero. Reports contain selected answers and summarized probe results only. Guided Setup asks for intended playback, lighting outputs and audio, then explicitly reads existing FPP settings for comparison. Current interfaces and hardware are reported rather than manually entered; the comparison differentiates consistent settings, observations, discrepancies and unknowns. No physical operation or topology is verified by these reads. Diagnostics and verbal Helper first classify where the problem is observed; all seven native symptom paths remain available, and timing, desktop-only, inaccessible-device and mixed cases offer manual guidance without API reads. Supported local FPP symptoms ask a context question, prioritize relevant read-only evidence, explain potential discrepancies and capture an explicit user-reported symptom retest. Audio/freeze and manual timing/mixed cases accept an optional occurrence pattern. Reports can include user/caller-reported cause, evidence basis, actual action and reason as structured categories, with no inferred root cause or automatic data storage. The verbal Zoom Room Helper uses the same locally managed knowledge with caller-reported checks and a redacted, optional download; it never reads the helper’s own FPP.

## Local test installation
On a spare FPP device, confirm the actual media plugins directory (commonly /home/fpp/media/plugins). Copy this entire folder there as `FPP-Assistant`, with permissions allowing FPP to read it. Do not overwrite an existing plugin. Refresh the FPP web interface and look under Status/Control, or open `/plugin.php?plugin=FPP-Assistant&page=assistant.php`. Remove only this folder to uninstall a manual copy. No restart should be necessary. Do not test during a live show.

## Publishing
The manifest has passed upstream metadata schema checks in CI; actual Plugin Manager lifecycle acceptance and publication remain pending. Repository: https://github.com/Darzoom/FPP-Assistant. Verify metadata against https://github.com/FalconChristmas/fpp-plugin-Template, and validate the manifest before installing through Plugin Manager. Public source is available; Plugin Manager registration is pending.

## Acceptance tests
- Open both workflows on Pi and Kulp/BeagleBone FPP 10.4.
- Exercise all answer paths, back and restart, and all seven symptoms.
- Verify endpoint paths and JSON schemas against the actual release; unavailable responses must not be treated as failures of hardware.
- Verify report download and absence of raw settings, credentials or addresses.
- Verify no configuration writes or show interruptions.

Current focus: feature freeze, stabilization and isolated acceptance. Detailed topology, storage and audio diagnostics are not established; see docs/TRACEABILITY.md.

## Version 0.2
Use Discover my equipment to read local interface and remote inventory APIs. No active scans, external dependencies or settings writes. The remote schema is not verified on FPP 10.4; unsupported responses remain unknown. Metadata follows the official template privacy structure; official review and native acceptance remain pending. Run `node tests.js` locally for fixture checks.

## License
GPL-2.0-only, approved by the repository owner. See [LICENSE](LICENSE).

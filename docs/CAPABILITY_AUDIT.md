# Capability reuse audit

## Sources inspected
- FPP pinned source 83019784e: https://github.com/FalconChristmas/fpp/blob/83019784e/www/co-pixelStrings.php
- xLights default branch source: https://github.com/xLightsSequencer/xLights/blob/HEAD/src-core/controllers/ControllerCaps.cpp (not yet pinned to a release)
- https://manual.falconplayer.com/054-channel-outputs/
- https://github.com/xLightsSequencer/manual/blob/main/chapters/chapter-five-menus/tools/fpp-connect.md
- https://kulplights.com/manuals/software/outputs/

## Findings
FPP readCapes loads generated media tmp/strings and platform-specific cape strings directories. Native UI has row revalidation, protocol grouping and cape driver selection. Do not copy its hardware tables or invoke firmware installation, deletion or output changes. A supported read-only capability endpoint has not yet been established.
ControllerCaps exposes maximum pixel ports, channels per port, pixels at 40 FPS including smart receiver variants, smart receiver count/types, input/pixel/serial protocols, DDP limits, null/group/zigzag limits, matrix ports and cape-version matching. Full XML inheritance/variant resolution and licensing/distribution review remain pending. Do not treat missing or zero fields as verified limits.
FPP Connect already handles discovery, upload scope, media, UDP output, proxies, FSEQ formats and output upload. Assistant should explain and compare, not reproduce uploads.
Kulp manual recommends xLights output configuration and FPP Connect. Owner rule: xLights Only expected for normal local FPP playback; do not assume all live-data testing is impossible.

## Decision
Use installed FPP capability data if an explicitly read-only interface is verified; use version-matched xLights definitions via a local import or properly licensed versioned adapter. Keep actual settings separate from capabilities and user-intended architecture. No runtime internet dependency, no external upload, no active scan, no production writes. Do not hardcode capacity values. Unknown or mismatched model/revision stays unknown.

## Next steps
1. Locate exact FPP read-only capability interface or safe local read adapter; inspect schema and native validation.
2. Pin xLights release and inspect actual definition XML and inheritance resolver; review license before redistribution.
3. Build normalized capability adapter with provenance, model/revision match and conservative unknown handling.
4. Test against synthetic fixtures and owner-approved offline exports. Preserve existing diagnostics and require regression pass.
5. Hardware acceptance deferred; no production requests.

## Regression
Vendor cycle run 49585692484 failed one browser case (30 passed); custom node regex had a double escaped digit class. Fixed in ba494dbdb40b958be5e298b0dc5b5a424f8cb431; rerun pending.

## Native cape integration preview
Pinned FPP www/api/controllers/cape.php confirms GET /api/cape/strings lists generated local tmp/strings keys and GET /api/cape/strings/{key} reads JSON. Implemented opt-in list and one selected lookup, bounded safe keys, local display of name/pinout/output entry count/serial/smart receiver flag. No inferred hardware match or capacity, no report inclusion. 89 assertions and 32 browser cases defined; CI pending. xLights versioned adapter and licensing remain pending. No production requests.

## Configured cape matching
Native co-pixelStrings.php maps subtype and pinout 1.x/2.x/3.x to base/-v2/-v3 JSON and counts output rows. Assistant deliberately does not use native fallback to older revisions. Explicit user-triggered lookup uses exactly one enabled supported group, exact listed key and matching returned name/pinout; detected cape ID membership is separate from physical revision verification. Limited driver and populated output-index review only; expansion mapping may be intentional. No capacity or receiver compatibility assertion. 96 unit assertions and 33 browser cases defined, pending CI. Previous native lookup run 49586679560 passed. No production requests.

## Local xLights capability preview
Reviewed upstream src-core/controllers/ControllerCaps.cpp default branch: Vendor/Controller/Variant, AbstractVariant and Base inheritance, exact variant lookup and aliases. License.txt is GPLv3; Assistant GPLv2 compatibility not resolved. No upstream source or definitions bundled. Independently implemented browser-only user-supplied .xcontroller XML preview for explicit MaxPixelPort, MaxPixelPortChannels, SupportsSmartRemotes fields; no inheritance, aliases, version matching or validation verdict. Reject DTD/entity declarations, limit 5 MiB and 500 variants. Synthetic browser fixture added; actual definition file retrieval attempts returned 404, real-file validation pending. 96 assertions unchanged, 34 browser cases defined. Prior workflow 49587522450 passed. No production requests.

## Inheritance and matching preview
Local single-file abstract variant resolution with explicit child precedence, bounded depth, cycle/missing/duplicate base handling; exact vendor/model/variant match against imported network XML, only unique matched variant auto-selected. No alias or cross-file resolution, no actual hardware identity or capacity verdict. No upstream files bundled. 105 assertions and 35 browser cases defined; CI pending. Previous run 49616142568 passed. Real upstream file and licensing review remain pending. No production requests.

## Advisory output comparison
Explicit user confirmation of selected definition applicability required. Compare complete unique populated local output indices and summed sequence channel assignments against positive integer declared MaxPixelPort and MaxPixelPortChannels. Unknown limits and incomplete/duplicate rows do not yield a pass. Review findings only: receiver expansion, grouping, physical limits and channel-limit semantics not verified. No reports or production writes. 112 assertions and 36 browser cases defined; CI pending. Previous run 49616494124 passed.

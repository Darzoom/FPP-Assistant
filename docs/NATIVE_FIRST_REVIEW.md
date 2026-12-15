# Native-first maintenance review
2026-12-15. Reviewed assistant.js, discovery.js, pluginInfo.json, menu.inc, architecture and capability audit; spot-checked FPP 83019784e cape.php, multisync.php, co-pixelStrings.php and current official template menu.inc.
| Area | Native source / existing implementation | Disposition |
|---|---|---|
| Status, sequence inventory | /api/system/status, /api/sequence | Keep native reads; no duplicate player or file manager |
| Network | /api/network/interface, gateway, dns | Keep interpretation; distinguish saved from effective settings; no network editor |
| MultiSync | /api/fppd/multiSyncSystems, /api/settings/MultiSyncRemotes and MultiSyncEnabled | Keep passive inventory; no scan or remote polling |
| Network outputs | /api/channel/output/universeOutputs | Keep bounded comparison; protocol numeric mapping duplicates native multisync.php labels; isolate and version-test, do not assume stable enum |
| Pixel outputs | /api/channel/output/co-bbbStrings and co-pixelStrings, /api/system/info?simple=1 | Keep native data; review redundant platform requests and custom channel arithmetic; no capacity verdict |
| Cape definitions | /api/cape/strings and selected key | Keep installed definitions, no bundled database; exact revision matching is a conservative subset of native logic; defer expansion |
| xLights network/layout comparison | User-local XML, FPP Connect already owns upload/configuration | Keep bounded comparison; no uploader or complete model parser |
| xLights ControllerCaps | Custom partial inheritance and limit interpretation | Highest avoidable maintenance risk; recommend defer/remove preview subject to owner approval; native xLights validation preferred. Real definition and license compatibility not verified |
| Audio/freeze/upload | Existing manual guidance | Keep guidance to native pages/logs; no duplicate log service or upload tool |
| Plugin integration | Official manifest/template | Current menu.inc produces same wrapped status link as template for this one entry; native lifecycle still unverified |
## Risks and actions
- All 12 diagnostic reads are local native APIs, but response schemas and numeric enums are version-sensitive. Source baseline is one FPP commit, not proof of supported contract across releases.
- Manifest min 10.4/max 0 does not establish tested compatibility. Verify release range in isolated FPP before release.
- Centralize endpoint allowlist and schema adapters; test unavailable/changed schemas. Avoid runtime fetching upstream source.
- Native UI has cape limits and validation; do not recreate full validation or copy hardware tables.
- Keep comprehensive beginner-visible findings and helper workflow; link to native pages where verified. No automatic writes.
- Architecture documentation lists only four endpoints and needs synchronization; update now.
- No runtime changes in this review; no production access. Full source contract audit and actual FPP acceptance remain open.

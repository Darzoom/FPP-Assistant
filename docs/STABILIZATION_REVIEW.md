# Stabilization inventory and UX review — 2026-12-15
Scope: current feature/fpp-compliance assistant.php, assistant.js and requirements reviewed. No runtime changes.
## Inventory
| Existing workflow | Guiding objective | Hobbyist presentation | Helper presentation | Disposition |
|---|---|---|---|---|
| Four setup questions | Correct configuration | One plain-language question, Not sure | Same questions as caller prompts | Keep, simplify |
| Seven symptom paths | Find and correct fault | Choose symptom, one next action | Structured checklist with evidence | Keep |
| Passive discovery | Correct configuration / find fault | Automatic local evidence where relevant | Optional local inventory, explicitly labeled | Keep |
| Twelve parallel diagnostic requests | Find fault | Hide API availability details; explain unavailable checks | Technical evidence | Keep, review request relevance |
| Network, gateway, DNS, MultiSync and sequence findings | Correct configuration / find fault | Relevant findings and safe next step | Full evidence and uncertainty | Keep, simplify |
| Hardware and port counts | Find fault | Only for partial-light symptoms or requested details | Port comparison | Keep |
| Native cape inventory and matching | Correct configuration | Hidden by default | Optional preview | Review |
| xLights network/model XML imports | Correct configuration / find fault | Optional when needed | Explicit local file comparison | Keep bounded |
| ControllerCaps import/inheritance/limit review | Correct configuration | Not required | Optional experimental preview | Defer expansion; review retention |
| Redacted support report | Find fault / corrective action | Share when needed | Interpret evidence | Keep |
## Current UX gaps (observed in source)
- Landing page has setup/troubleshoot/discover buttons but no audience choice.
- Setup asks four fixed questions even when evidence might already answer some; technical terms such as Remote and subnet need explanation.
- Every symptom displays generic recommendations, all twelve API results, all findings, port details, cape controls and XML imports in one long view.
- No separation of caller-reported evidence from local FPP evidence; helper must not run local diagnostics as if they were caller results.
- Recommendations are static lists rather than evidence-linked next actions; audio and freeze guidance are manual, not verified diagnostics.
- Requirements R10 is stale: gateway/DNS/output checks exist, topology/audio automation deferred.
## Proposed stabilization order
1. Introduce audience choice with hobbyist default; helper path explicitly asks whether working on caller device or guiding verbally. No new remote access.
2. Use progressive disclosure for technical findings, ports and imports; preserve existing controls and regression coverage.
3. Prioritize symptom-relevant findings and one safe next action; keep unknown separate from passed.
4. Review safety/privacy, duplicate output handling, stale comparison state, actual FPP integration and compatibility before beta.
## Acceptance
A first-time user can choose a goal and proceed without knowing protocol names or supplying XML. A helper can use existing symptom guidance without querying their own FPP as caller evidence. Existing local diagnostics remain read-only. Test both paths, navigation/cancellation, optional detail access and redaction. No hardware acceptance yet; no production changes.

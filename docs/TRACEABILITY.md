# Requirements-to-test traceability — 0.2.1-dev
Baseline: docs/REQUIREMENTS.md R01–R10, AGENTS.md and ROADMAP.md owner-approved stabilization criteria. Evidence: CI run 49624459960 passed; runs 49625712881, 49625916793 and 49626169974 passed; approved simulator baseline 16db066, CI run 50071616906: 105 browser tests passed. Subsequent runtime correction 09695ac, CI 50112886304: 109 browser tests and other gates passed. Limited owner-operated read-only master-build Player and 10.6 Remote response checks and successful reported defect retests are documented in DEVELOPMENT_STATUS.md; full native acceptance remains pending.
| ID | Implementation | Automated evidence | Remaining acceptance |
|---|---|---|---|
| R01 | assistant.js setup; discovery.js setupComparison | three intent questions; setup wizard back and completion; intent/evidence comparison, disagreement and retry tests | first-time hobbyist usability |
| R02 | allowlisted local GET; discovery | discovery scenarios; verbal helper no local requests; allowlist unit tests | native FPP read-only behavior |
| R03 | observed-stage triage; seven symptom context profiles, focused evidence and scoped user-reported verification | every context fixture; all seven troubleshooting cases; network vs synchronization, local vs external port, audio responsibility; manual timing, desktop, access and mixed paths; triage zero-API tests | field-case replay: see FIELD_SCENARIO_ACCEPTANCE.md; real symptom resolution and prioritization |
| R04 | discovery.js diagnose | diagnostic, availability, static mismatch, overlap, pixel, protocol and modern/legacy MultiSync role tests; zero/one pixel-group equivalence and invalid/partial group regression tests; FPP 10.6 missing outgoing setting envelopes, explicit disabled vs unknown vs missing values, role-specific findings and redacted report | actual API shapes and hardware |
| R05 | selected JSON exports; setup intent and redacted comparison; observed stage/pattern; structured user-reported cause/action/reason | redacted report; gateway/DNS redaction; timing report; setup comparison redaction | independent privacy review |
| R06 | timeout, cancellation, normalization | availability, cancel obsolete discovery, setup cancellation/retry, malformed fixtures and unsupported enable flags; endpoint unit assertions | native version compatibility |
| R07 | manifest, menu, lifecycle hooks | upstream schema, PHP/shell lint, isolated lifecycle | real Plugin Manager install/menu/upgrade/uninstall; official review |
| R08 | PHP/JS runtime; no AI dependency | source/dependency review | independent review |
| R09 | development branch, isolated simulator | allowlist and browser route restrictions | owner authorization for any future native testing |
| R10 | gateway, DNS, network outputs, MultiSync, direct pixels | gateway/DNS, static mismatch, output overlap, direct pixel/protocol | partial: topology and audio-specific diagnostics not established; defer scope decision |
| S01 beginner-first | plain language and collapsed evidence | beginner details collapsed; static mismatch guidance | novice demonstration, all explanations |
| S02 helper | verbal path shares symptom context and rules; explicit caller-reported checks and redacted report | verbal Helper no local API requests; step back/invalidation and report test; manual handoff paths and caller evidence basis | field-case verbal replay; caller usability and interpretation |
| S03 comprehensive visibility | review and unknown findings visible | beginner sees unrelated review findings | symptom prioritization and not-applicable distinctions |
| S04 native-first | centralized FPP_READS and platform selection | only applicable pixel output endpoint; hardware selection cases | independent maintainability review; capability preview disposition |
| S05 performance | elapsed API collection and per-request timing | timing report test passed | isolated baseline established (median 18 ms); comparative and native timing deferred |
| S06 release governance | feature freeze, owner approval | documented policy | independent review, resolved blockers, native acceptance, owner-approved beta/release |
No row is a claim of native acceptance. R10 retains original scope and explicitly records partial coverage. S01–S06 are traceability identifiers assigned here, not new feature authorizations.

See [RELEASE_READINESS.md](RELEASE_READINESS.md) for readiness decision and outstanding gates.

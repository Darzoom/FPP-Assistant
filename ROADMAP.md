# Roadmap
## Current: 0.2.1-dev — feature freeze and stabilization
Owner approved 2026-12-15. Core purpose: help hobbyists establish correct configuration, isolate faults and choose safe corrective actions. No new functional scope without owner approval.

## Stabilization sequence
1. Inventory existing features against the three guiding questions; classify keep, simplify, defer or remove (removal requires owner review).
2. Review code, API safety, privacy, error handling, false positives, compatibility and duplication of native FPP/xLights functionality.
3. Simplify beginner workflows; expose advanced previews only where useful and label uncertainty.
4. Consolidate documentation, requirements traceability and regression coverage; fix defects before release.
5. Validate actual FPP Plugin Manager install/menu/upgrade/uninstall and read-only behavior on isolated non-production FPP; obtain owner-approved hardware acceptance.
6. Independent review and owner-approved limited beta with Zoom Room helpers; collect feedback before expanding scope.

## Scope disposition
Keep guided setup, passive discovery, network/MultiSync/output diagnostics, symptom troubleshooting, redacted reports and bounded xLights/FPP comparison. Simplify existing capability previews; do not expand them into a duplicate controller database. Defer new topology/health-check features until owner prioritizes them after stabilization; defer detailed timing, advanced receiver compatibility, automated corrections and full model validation. Existing code remains intact pending review.

## Release gates
Passing CI, independent review, requirements traceability, resolved release-blocking defects, verified non-production installation lifecycle and approved hardware acceptance, owner release approval. Production FPPGarage remains read-only; no installation. No dates or release commitments implied.

## Beginner-first acceptance criteria
Default workflows must be understandable to a first-time hobbyist without knowing IP protocols, cape revisions, channel arithmetic or receiver terminology. Reuse existing read-only discovery, avoid redundant questions, provide plain-language next steps and optional technical details. Capability imports are optional advanced support aids, not prerequisites. Stabilization review must identify and simplify unnecessary choices, jargon and manual data entry. No runtime change authorized by this documentation update.

## Audience-specific UX acceptance
Provide separate Hobbyist Assistant (default, plain-language guided setup/troubleshooting) and Zoom Room Helper (structured questions, optional technical evidence, configuration comparisons and support report interpretation) entry points over one diagnostic engine. Helpers must be able to guide a caller without assuming access to the caller's FPP; never mistake the helper's local device for the caller's device. Review existing functionality for reuse and identify gaps before implementing. No new remote access or feature expansion authorized.

## Diagnostic presentation refinement
Show beginner-visible diagnostic summary, reported-problem findings and additional actionable findings, with safe next steps and uncertainty. Keep raw technical evidence optional. Do not suppress unrelated concerns or count API success as configuration pass. This supersedes any earlier suggestion to display only symptom-relevant findings. Existing checks only; feature freeze remains.

## Native-first maintenance acceptance
During stabilization, inventory each existing check and workflow against native FPP capabilities and authoritative repositories. Record source, interface stability, version compatibility, duplication risk, licensing and fallback behavior. Prefer native navigation and interpretation over parallel implementations. Review capability previews for avoidable maintenance; no removal without owner review. Feature freeze remains in effect.

## Stabilization priorities (owner approved)
Maintainability, usability and reliability are coequal release criteria. Next review/refactor work should centralize native API contracts, reduce avoidable duplication, preserve comprehensive beginner-visible diagnostics and helper guidance, and verify regression and isolated FPP acceptance. Experimental capability preview disposition still requires owner approval; no silent removal.

## Long-term direction — owner endorsed 2026-12-15
After read-only stabilization and acceptance, plan a separately gated configuration-correction phase: generate proposed changes, preview differences, validate, back up, obtain explicit approval, apply through supported native FPP APIs where possible, verify and provide recovery/rollback. Preserve unrelated settings; prevent writes during playback; disclose restart/reboot and network lockout risks. Prefer native validation and persistence over direct JSON rewriting. This is roadmap approval only, not authorization to implement writes in the current release or access/change production. Detailed scope, write permissions and isolated acceptance require separate approval.

## Evidence-led support and education — owner endorsed 2026-12-15
Treat every support interaction as a fresh assessment of the current symptom, without assumptions based on caller identity, reputation or prior incidents. Prior history is evidence, not a diagnosis. Distinguish repeated symptoms, confirmed recurring causes, new incidents and unverified prior resolutions. During current corrective-guidance review, explain evidence, why it matters, recommended action, rationale, possible consequences and verification; avoid unnecessary changes and unsupported root-cause claims. Future separately gated scope: adaptive test-result-driven troubleshooting, avoidance of repeated completed tests where evidence remains applicable, and user-controlled local troubleshooting history recording evidence, rationale, changes and verified outcomes. Protect privacy and avoid caller profiling or helper rankings. No new runtime feature or production access authorized by this roadmap update.

## Community-maintained local knowledge — owner direction 2026-12-15
Separate shared symptom guidance from application logic into version-controlled structured knowledge distributed with the plugin and usable offline. Enable helpers to propose additions and corrections without editing application logic. Proposed governance: reviewed contributions, maintainer approval, versioned publication, validation and regression checks before distribution. Begin by preserving the seven existing workflows and their semantics; no remote runtime dependency, automatic updates, production writes or new contributor permissions implied. Contributor roles and approval policy require owner confirmation before granting access. Future structured evidence and adaptive branching remain separately gated.

## v0.3.0 visual baseline — owner approved 2026-12-16
Use the approved dashboard prototype: dark navy application identity, Overview/Setup/Diagnostics/Helper navigation, compact evidence-backed status panels, configuration findings with review/unknown distinctions, and consistent workflow workspace. Prototype numbers are illustrative only. Preserve read-only policy, native-first integration and locally deployed knowledge. No automatic production checks or new write capabilities are authorized. Implement and validate in the isolated simulator first; improve simulator startup, test accessibility and responsive layout, and obtain owner evaluation before tagging a release. Prior interface revision 89e4891 is not visually accepted.

## Core product direction — owner approved 2026-12-16
The entire FPP lifecycle is now the core product scope: Install → Connect → Configure → Validate → Troubleshoot. The existing locally installed plugin is one component, not the sole entry point. Provide a standalone beginner entry point accessible before FPP or storage media is prepared, with equipment identification, official image selection and flashing guidance, first boot, initial connectivity and native plugin installation guidance. GitHub Pages is the proposed hosting approach, subject to implementation and verification. Share reviewed knowledge and visual conventions with the local plugin where practical; prefer official FPP resources over duplicating maintenance. Do not promise browser-based LAN discovery or native configuration access from the public site. Preserve local read-only diagnostics, privacy, explicit user actions, and existing production restrictions. The owner approved the expanded core scope, not automatic installation, production writes, or publication of a live site. Prioritize the beginner journey and handoff requirements before adding further plugin features. Existing v0.3 visual baseline is owner accepted; full functional and native acceptance remain pending.

### Distribution independence — owner decision 2026-12-16
xLights integration is a future opportunity, not a prerequisite or dependency for product success. Develop and distribute FPP Assistant independently; do not require changes to xLights or approval from its development team. Preserve compatibility with existing xLights workflows and consider optional launcher integration after demonstrating community value. Avoid dedicated website infrastructure. Standalone distribution format (self-contained browser application versus desktop application, with optional managed static hosting) remains to be selected by the owner.

### Beginner installation guidance — 2026-12-16
Owner identifies Raspberry Pi Imager as the currently recommended imaging utility with FPP image selection. Prefer this existing utility for supported hardware; verify current official FPP guidance, image availability and hardware compatibility before publishing instructions. Guide equipment identification, storage selection, image selection, destructive-write warning, write/verification, first boot and connectivity. Provide official alternative paths where needed. Do not build a competing imaging utility. Owner preference is no additional desktop software installation for the Assistant itself; standalone distribution decision remains open.

### Standalone delivery decision — 2026-12-16
Proceed with browser-based standalone Assistant, intended for GitHub Pages managed static hosting, with optional downloadable offline HTML. No dedicated server, accounts, backend or additional desktop runtime. Develop and test before publication. Initial milestone: beginner entry point and guided lifecycle routing; verify hardware-specific instructions against official sources before release. Native plugin remains the local diagnostic component.

### Integrated education — owner approved 2026-12-16
Teach concepts before decisions that depend on them. Establish familiarity before hardware identification; explain xLights sequencing, FPP playback, pixel control, separate and combined hosts. Introduce Player/Remote, addressing, protocols, channels and audio at relevant decisions. Allow experienced users to bypass explanations. Keep guidance contextual, beginner-friendly and evidence-led. Initial familiarity routing is implemented; detailed lessons, helper parity and acceptance testing remain pending.

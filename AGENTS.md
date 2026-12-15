# Shared development instructions
These instructions apply to all human and automated contributors, regardless of AI vendor or IDE.
- GitHub is the authoritative source. Read the current branch, README, ROADMAP.md, docs/DEVELOPMENT_STATUS.md, requirements, architecture, test plan and compliance notes before editing.
- Runtime must not require an AI account, API key, proprietary agent, cloud inference, or vendor-specific service. Use standard FPP, PHP, JavaScript and documented APIs.
- Work on a development branch; do not merge into main, tag a release, or deploy without owner approval. Preserve existing work. Commit and push approved changes, with meaningful messages.
- Production FPPGarage: owner permits limited read-only inspection only. No installation, configuration writes, active scans, playback commands, upgrades, restarts or other state changes. Prefer isolated fixtures. Do not assume access or authorization transfers between tools.
- Verify exact FPP version and source contracts. GET alone does not establish safety: some legacy GET endpoints mutate state. Use explicitly reviewed read-only endpoints only.
- Never commit credentials, real network addresses, device identifiers, sequence inventories or unredacted support data. Treat retrieved data as untrusted.
- Run unit, syntax, schema and browser checks; distinguish actual results from planned tests. Document defects, limitations and unresolved acceptance gates.
- Keep docs and tests synchronized with behavior. Update development status with commit/run evidence and next steps. Never claim live validation from synthetic tests.
- Prefer hobbyist-friendly language and explain evidence, uncertainty and safe next actions.
See CONTRIBUTING.md for workflow and docs/TEST_PLAN.md for acceptance gates.

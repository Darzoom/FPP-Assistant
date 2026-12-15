# Troubleshooting knowledge

Edit `workflows.json` to propose improvements to the seven existing workflows. No JavaScript changes are needed for wording changes. Schema version 1 uses symptom names as keys and ordered arrays of nonempty plain-text instructions. Keep existing symptom names for compatibility. Each instruction should explain the action, diagnostic purpose, interpretation and relevant precautions. Avoid unsupported conclusions and unnecessary changes. End with verification where applicable.

Contribute through a GitHub pull request (fork if needed). Include evidence or native FPP references, applicable versions/hardware, reason for change and proposed verification. A maintainer should arrange technical review and passing regression checks before approval. Do not include caller identifiers, credentials, private addresses or configuration dumps. Do not edit installed files on a running show. Approved knowledge ships with the plugin and works offline. No new permissions or automatic update mechanism are implied.

## Publication gate

`schema.json` defines the supported structure; GitHub CI validates it and runs browser regressions. A passing schema check is not evidence of technical correctness. Use the pull request checklist, obtain technical review and maintainer approval, and publish only through an approved plugin release. Changes are not downloaded automatically by installed assistants. Git commit and release revisions provide provenance; preserve prior approved releases for recovery. Branch protection and reviewer assignments must be configured separately by the repository owner.

# Requirements
| ID | Requirement | Verification |
|---|---|---|
| R01 | Guide hobbyists through role, connection, controller and audio choices | Browser setup test |
| R02 | Passive discovery only | Source review, isolated browser tests |
| R03 | Symptom-driven troubleshooting | Seven symptom browser cases |
| R04 | Reported daemon, role, network and inventory findings with uncertainty | Unit and browser tests |
| R05 | Redacted local support reports; no external telemetry | Report tests and review |
| R06 | Bounded, cancellable requests and defensive parsing | Timeout, cancellation, malformed fixtures |
| R07 | Official FPP plugin metadata and integration compliance | Schema CI; native integration acceptance pending |
| R08 | AI-vendor-independent runtime and contributor workflow | Dependency and documentation review |
| R09 | No production writes without explicit owner authorization | Review; isolated testing |
| R10 | Gateway, DNS, channel outputs, topology and audio diagnostics | Partial: gateway, DNS and supported output checks implemented; topology and audio-specific diagnostics not established |

See [TRACEABILITY.md](TRACEABILITY.md) for detailed coverage and remaining acceptance gates.

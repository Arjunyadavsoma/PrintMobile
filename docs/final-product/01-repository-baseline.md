# Repository Baseline (final)

| Repo | Phase 14 baseline | Final | Branch |
|---|---|---|---|
| PrintMobile | `37260a7` | `0346e17`+ | `phase-15/production-validation` (pushed) |
| printshop-saas | `ee13199` | `8ab9f19` → `5dbbb5f` fix | `phase-16/saas-reliability` (pushed) |
| PrintEXE | `9b514f2` | `4503e1c` (upstream device-linking feature) | `main` (untouched by us) |

Upstream moved during the phase: the SaaS and PrintEXE both gained an
authenticated device-linking feature (PRs #23 / #4); compatibility was
inspected — no protocol breaks for the app's surfaces (pairing ticket, pair,
heartbeat, claims, status reports all re-verified live after the change).

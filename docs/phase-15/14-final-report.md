# Phase 15 — Final Validation Report

Branch: `phase-15/production-validation` from `37260a7` (the Phase 14
baseline; verified ancestor — no upstream movement since).

## Starting SHAs → final SHAs

| Repo | Start | End |
|---|---|---|
| PrintMobile | `37260a7` (main) | this branch (see git log; all commits below) |
| printshop-saas | `ee13199` | unchanged (read-only; findings reported, not patched) |
| PrintEXE | `9b514f2` | unchanged |

## What was executed (evidence-backed)

1. **Baseline** (00) — all three repos, tags, artifacts, CI state recorded.
2. **Environments** (01) — production-mode URL enforcement (HTTPS + public
   host, fail-safe boot), environment matrix, 6 new enforcement tests.
3. **Signing** (02) — fail-safe Gradle signing + a hard signing gate for
   tagged production releases; secrets/backup/rotation documented; no
   keystore invented on the owner's behalf.
4. **Device testing** (03) — full 9-row plan for the two available devices;
   physical execution BLOCKED (no hardware) — honestly labeled.
5. **LIVE BACKEND** (04–07) — a real SaaS + PostgreSQL 16 instance was
   provisioned locally (seeded, with four documented SaaS-defect
   workarounds) and the app's REAL production stack was verified against it:
   **41/41 live E2E tests**, covering auth reliability (rotation/replay/
   concurrent-refresh single-winner), the complete customer flow (discovery
   → 2 MiB chunked upload with idempotency + conflict rejection →
   server-authoritative page counting → integer-paise server quotes →
   idempotent placement → UPI checkout → token-secure tracking), payment
   verification (UTR never pays; owner confirm does; duplicates idempotent),
   merchant isolation (cross-shop 404/403, payment gate to the queue,
   status reflection), and the device protocol (one-time tickets, heartbeat,
   both claim mechanisms incl. no-double-dispatch, idempotent status
   reports, uncertain outcomes preserved + operator-only resolution,
   revocation).
6. **Security** (09) — 10 findings; every Critical/High fixed and
   regression-tested; 2 Medium/Low documented with upgrade paths.
7. **Performance** (10) — bounded memory/retries/polling verified at source
   level; live tier exercised the flows end-to-end.
8. **Tests** (11) — 116 unit/contract/security tests + 41 live E2E = 157,
   all green; tsc ×2 + lint clean.
9. **Release** (12) — hardened signed-release workflow (gate, verification,
   checksums, metadata, labeled internal artifacts).

## Capability table

| Capability | Status | Evidence | Remaining issue |
|---|---|---|---|
| Release signing | ⚠️ configured+gated, **owner keystore missing** | 02-signing, workflow gate | RE-03: owner must set 4 secrets |
| Physical Android | ⬜ BLOCKED | 03-device-testing | no hardware here |
| Authentication | ✅ live-verified | 04 (8 live tests) | encrypted storage (S-6) |
| Shop discovery | ✅ live-verified | 05 | — |
| Upload | ✅ live-verified (chunked, idempotent, conflict-safe) | 05 | — |
| Pricing | ✅ live-verified (server-authoritative, integer paise) | 05 | — |
| Payment | ✅ live-verified (manual-UTR model) | 05 | real gateway sandbox (RE-05) |
| Order tracking | ✅ live-verified (token-secure) | 05 | — |
| Merchant operations | ✅ live-verified (isolation + gate) | 06 | SaaS P2 transition 500s on manual paths |
| PrintEXE pairing | ✅ live-verified (simulated device) | 07 | real Windows client unverified |
| Physical printing | ⬜ not verified | 07 | no printer; SaaS P1 chain upstream |
| Notifications | ⬜ none exist (honest) | 08 | FCM project (owner) |
| Security | ✅ Critical/High resolved + regression-tested | 09 | S-6/S-8 documented |
| CI/CD | ✅ green on every commit | 11, 12 | — |

## Classification: **READY FOR INTERNAL TESTING**

Rationale: every gate executable in this environment — including the entire
customer/merchant/device flow against a real backend — is green with real
evidence, and all Critical/High security findings are fixed and
regression-tested. Closed Beta is blocked only by external inputs: the owner
keystore (RE-03), a deployed staging/production environment (RE-01/05), a
physical device pass, and the SaaS-side P1/P2 fixes upstream.

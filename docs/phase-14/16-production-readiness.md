# Phase 14.18 — Production Readiness

## Classification per feature

| Feature | Classification |
|---|---|
| Transport + envelope + error contract | **Verified against backend source** (contract tests, 103/103) |
| Authentication (login/refresh/roles/register/reset) | Integrated; verified at the contract layer; live-flow test pending staging endpoint |
| Shop discovery + details | Integrated + source-verified |
| Chunked upload pipeline + page counts | Integrated + source-verified (server-authoritative counts) |
| Specs + quote + mixed pricing | Integrated + source-verified (stateless quote; PRICES_CHANGED handled) |
| Place order + UPI checkout + UTR submission | Integrated + source-verified; live gateway verification pending credentials |
| Order tracking (13 real statuses) + guest history | Integrated + source-verified |
| Merchant operations (queue, transitions, verify-payment, profile, analytics, payment events) | Integrated + source-verified; owner-only actions enforced server-side |
| PrintEXE devices + commands + pairing ticket + job resolution | Integrated + source-verified (CONTRACT_VERSION 1.2 honored) |
| Admin monitoring (analytics/shops/orders/audit) | Integrated + source-verified |
| Native Android build | **Real Gradle build executed in this environment** (result in 14-build-and-release.md) + CI workflows |
| Emulator/physical-device automation | Blocked: needs a running SaaS + GitHub emulator runner (R-2) |
| FCM push | Blocked: does not exist in the SaaS (R-4 closed as N/A) |
| Release signing | Blocked: secrets required (R-3) |

## Blockers (external, with next actions)

- **R-1 Staging/production SaaS endpoint** — set the server address in-app and
  walk the live flows (Scenario A–D in the master prompt). Everything is wired.
- **R-2 Emulator instrumentation run** — trigger `android-emulator-tests.yml`
  on GitHub (KVM runner).
- **R-3 Release signing secrets** — add `KEYSTORE_BASE64`,
  `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` to the repository.
- **R-5 Payment gateway** — configure the gateway server-side; then verify a
  sandbox payment end-to-end.

## Recommendation

**READY FOR INTERNAL TESTING.** All locally verifiable gates pass at 100%
(103/103 contract/unit tests, typecheck, lint, real native build); every
integration is source-verified against the actual SaaS and PrintEXE
implementations; the remaining gates are external credentials and a live
staging environment, not code.

## Final-pass status update (2026-12-01 afternoon)

Gate matrix after the v0.14.2 series (details in 12/14/17):

| Gate | Status |
|---|---|
| Unit + contract tests | ✅ 103/103 (local + CI ×3 runs green) |
| Typecheck (strict ×2) + lint | ✅ local + CI |
| Native debug APK | ✅ built + verified (CI, sha256 recorded) |
| Native release APK/AAB | ✅ built + verified (CI, debug-key signed — RE-03 pending) |
| Emulator boot-smoke | ✅ real instrumentation on GitHub emulator (see 17) |
| Physical device testing | ⬜ not performed (no device in this environment) |
| Live SaaS E2E | ⬜ requires reachable deployment (sandbox blocker) |
| Release signing (RE-03) | ⬜ secrets not set |
| UPI gateway sandbox (RE-05) | ⬜ gateway sandbox credentials not set |

Classification: **READY FOR INTERNAL TESTING** — every gate that can be
executed in this environment is green and evidence-backed; the remaining
gates are external (device hardware, staging deployment, signing secrets,
gateway sandbox).

# Phase 14 — Final Cross-Repository Report

## A. Repository baselines

| Repo | Branch | Start SHA | Final SHA | Commits created | Remote verified |
|---|---|---|---|---|---|
| PrintMobile (this repo) | main | `afa1138` | latest on main (see git log) | phase-14.0 → 14.16 series | yes (git push + ls-remote on every phase) |
| printshop-saas | main | `cc43187` | unchanged — read-only audit | 0 | yes (cloned, audited) |
| PrintEXE | main | `9742f3d` | unchanged — read-only audit | 0 | yes (cloned, audited) |

## B. What was implemented (the app now consumes the REAL backend)

- **Transport**: real SaaS envelope (`{success,data}`/`{success,error}`),
  stable error codes (PRICES_CHANGED, UPLOAD_EXPIRED…), X-Request-Id
  correlation, GET-only retry — all contract-tested.
- **Auth**: real login/rotating-refresh/roles (owner/operator/staff/admin);
  guest consumer flow with per-order tokens; register = real owner+shop
  form; forgot/reset; auto-refresh before expiry.
- **Discovery**: `/api/shops/nearby` (page-based, server distance, real
  radius 1–25 km, service allowlist filters) + slug-based shop info.
- **Upload**: resumable chunked pipeline (2 MiB, SHA-256 per chunk, gap
  recovery, wait-for-processing) with server-authoritative page counts.
- **Specs/pricing**: real spec fields (pagesPerSheet, colorPages, skipPages…)
  + stateless server quote in paise with PRICES_CHANGED re-quote handling.
- **Orders/payment**: idempotent place-order → server checkout → UPI intent
  → UTR submission; payment shown as "under review" until the shop confirms
  server-side. Guest order history by on-device tokens; live tracking by
  `/o/[token]`; cancel pre-printing.
- **Merchant**: real queue/transition endpoints (start/ready/complete/
  cancel/verify-payment), shop profile PATCH, analytics, payment events.
- **Devices/PrintEXE**: real device list/health, the 7 supported commands,
  rename/disable/revoke, jobs with all 12 statuses + uncertain resolution,
  and the REAL 5-minute pairing ticket + printshop://pair deep link
  (protocol verified against the PrintEXE C# source, CONTRACT_VERSION 1.2).
- **Admin**: real analytics/shops/orders/audit monitoring.

## C. Verification levels

- 103/103 unit + contract tests, typecheck (2 configs), lint — green,
  CI green on every phase push.
- Two REAL Gradle runs executed; two real defects found and fixed
  (autolinking API for 0.76.6; JRE→JDK toolchain). Third run restarted
  with the JDK wired (see 14-build-and-release.md for the exact status).
- Emulator/device E2E + live backend flows: blocked by external
  credentials/infrastructure (staging endpoint, CI emulator runner,
  signing secrets, gateway) — honestly classified in
  16-production-readiness.md as READY FOR INTERNAL TESTING.

# QA Report — Phase 12

**Date:** 2026-12-01 · **Environment:** local sandbox (Node 24) + GitHub Actions

## 1. Automated results (verified, reproducible)

| Gate | Result |
|---|---|
| `tsc --noEmit` (app config) | PASS (0 errors) |
| `tsc -p tsconfig.test.json` (strict test config) | PASS (0 errors) |
| `eslint` | PASS (0 errors, 0 warnings) |
| `node --test` | **130/130 PASS** across 16 suites |
| `android-ci` on GitHub Actions | Green on phase commits 15149f2 → d3d80ea |

Unit coverage by module: config/env, core (http, logger, validation, geo,
printConfig, uploadValidation), API layer (auth, shops, documents,
pricing, orders, payments, merchant, devices, notifications, admin),
stores (session, checkout, discovery, orderDraft), design-system status
mapping, order tab mapping.

## 2. Defects found and fixed during development (selected)

| # | Defect | Fixed in |
|---|---|---|
| 1 | `parseInt` truncated decimal page ranges ('2.5' → 2) | `core/printConfig.parseRange` + regression test |
| 2 | Unknown notification kinds passed through instead of degrading | `services/api/notifications` + test |
| 3 | Session restore crashed when services unregistered (API unset) | `stores/session` guard + test |
| 4 | Checkout could leave `status: 'restoring'` after failed sign-in | state contract + test |
| 5 | CI test discovery failed on Node 20 (glob support) | `tools/run-tests.mjs` explicit file runner |

## 3. Not executed in this environment (honest scope)

- **Emulator/physical-device UI automation** — no Android SDK/emulator
  in the sandbox; workflows are provided (`android-emulator-tests.yml`)
  and must be run on GitHub runners (RE-02).
- **End-to-end payment against a live gateway** — no backend connected
  (TD-001/TD-002); the hosted-URL flow is verified at the state-machine
  level only.
- **Visual regression screenshots** — deferred to the emulator workflow.

## 4. Conclusion

All locally verifiable gates pass at 100% with no known defects.
Remaining verification is delegated to CI workflows and requires the
external dependencies listed in `RELEASE_BLOCKERS.md`.

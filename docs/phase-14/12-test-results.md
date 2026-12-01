# Phase 14.14 — Test Results

## Automated suites (all run in this environment; commands + results)

| Suite | Command | Result |
|---|---|---|
| Pure-logic + contract unit tests | `npm test` = `tsc -p tsconfig.test.json && node tools/run-tests.mjs` | **103/103 pass** (18 suites) |
| Type safety (app config, strict) | `npx tsc --noEmit` | pass (0 errors) |
| Type safety (test config, noUncheckedIndexedAccess) | `npx tsc -p tsconfig.test.json` | pass |
| Lint | `npm run lint` | pass (0 errors) |
| Real Gradle build | `cd android && ./gradlew assembleDebug` | see 14-build-and-release.md |
| CI (android-ci) | GitHub Actions on every push | green through `cc30f50` at writing |

## Coverage by area (contract tests against the REAL SaaS shapes)

- **Transport/envelope**: success `{success, data}` unwrapping, error
  `{success:false, error:{code,message,details}}` mapping for every status
  (400/401/403/404/409/413/429/5xx), 2xx-without-envelope rejection,
  timeout, single-retry on GET, verbatim headers (X-Order-Token,
  X-Request-Id).
- **Auth**: login/register/refresh/logout/forgot/reset paths; rotating
  refresh; role verification via /me; session-restore matrix (no token /
  valid / rejected / transient); JWT expiry decode.
- **Discovery**: `/api/shops/nearby` (NOT under /v1!) query building,
  radius values, nearest-vs-name without coords, pagination.
- **Upload**: real type/limit validation (50 MB, 10 extensions), base64
  decode vectors incl. 2 MiB round-trip, chunk-checksum equality.
- **Consumer flow**: uploads/init paths, specs, quote, place-order
  (idempotent refs; PRICES_CHANGED with fresh quote in details), checkout
  (X-Order-Token), UTR payment submission, guest tracking by token.
- **Merchant**: order list/queue endpoints, per-action transition
  endpoints, owner-only verify-payment, job resolution, page-count
  confirmation, payment-event normalization.
- **Devices**: commands, PATCH/DELETE device, pairing ticket.
- **Admin**: analytics, audit, shops/orders pagination.
- **Domain**: paise→INR formatting (en-IN grouping), order-status
  normalization, draft lifecycle, mixed page-range classification.

## Integration/E2E status (honest)

- Emulator/physical-device automation and a live backend run are NOT
  executed in this environment (no running SaaS instance; no emulator —
  the real Gradle build IS executed; see 14-build-and-release.md).
  Live-flow verification requires a deployed/staging SaaS endpoint
  (tracked in 16-production-readiness.md, blocker R-1).
- Windows PrintEXE suite: untouched (its own repository CI was green at
  `9742f3d`; no protocol changes were made by this phase).

## Final-pass verification (2026-12-01, after environment recovery)

- Restored tree (remote `9175345`) re-verified from scratch: **103/103 pass**
  (`npm test`), strict typecheck ×2, lint — all green.
- `android-ci` (GitHub Actions) for `9175345`: **completed success**.
- Dependency-compatibility fix verified by real codegen runs:
  `react-native-screens` pinned to 4.4.0 (the RN 0.76.6-compatible line) —
  the 0.76.6 codegen parses it (4.30.1 failed with `Unknown prop type`).
- Sibling drift since the Phase 14.0 audit re-verified: zero API-route
  changes in `printshop-saas` (`git diff --name-only cc43187..c0b240a -- src/app/api`
  = cron/cleanup only); zero protocol changes in `PrintEXE`.

## Final-pass CI verification (2026-12-01 afternoon, v0.14.2 series)

- `android-ci` green on **every** phase-14-final commit: `44622d2` (run 46669328770),
  `612f933` (run 46670757984) — 103/103 tests + strict typecheck + lint, twice.
- Local re-verification on the final tree with the new RN CLI devDependencies:
  **103/103 pass**, `tsc --noEmit` + `tsconfig.test.json` compile, ESLint — all green
  (adding `@react-native-community/cli` changed no production code paths).
- Release Metro bundle verified locally by running the exact bundling command:
  exit 0, 1,595,115-byte `index.android.bundle` + 17 asset files.
- Emulator boot-smoke instrumentation added (`AppBootSmokeTest`, 2 tests) —
  executed on a real GitHub-hosted API-34 emulator by `android-emulator-tests.yml`
  (metro on the host + `adb reverse`): result recorded in 17-final-verification.md.

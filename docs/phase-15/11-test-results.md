# Phase 15.11 — Test Results (final tree)

## Full inventory (branch phase-15/production-validation @ 4adb61b+)

| Tier | Count | Result |
|---|---|---|
| Unit + contract (node:test, `npm test`) | 116 | ✅ all passing (116 pass + 41 live skipped when no backend) |
| Security regression (manifest surface) | 7 (of the 116) | ✅ all passing |
| Environment enforcement (production URL rules) | 6 (of the 116) | ✅ all passing |
| **Live E2E vs a real SaaS + PostgreSQL** | **41** | ✅ **all passing** (npm run test:live with LIVE_SAAS_BASE_URL) |
| Typecheck (strict, main + test tsconfig) | — | ✅ clean |
| ESLint | — | ✅ clean |

## What the 116 unit/contract tests cover

Core: base64/chunk checksums (2 MiB boundaries), page-range validation
(invalid/out-of-bounds/overlapping/duplicate/unknown-count), print config
classification (B&W/color/mixed/copies/limits), upload validation (real
SaaS types + 50 MB + 200 MB budget), HTTP envelope/error/timeout/retry
semantics, logger redaction, geo math, design-system status mapping, env
enforcement (15.1), manifest security (15.9).
API contracts: every saasApi call's real route, method, headers
(X-Order-Token placement), pagination, error codes (incl. PRICES_CHANGED
with the fresh quote), payment submission, pairing tickets, device
commands, admin surfaces, paise formatting (SaaS-matching INR format).
Stores: session (single-flight refresh, rotation, clear-on-401, restart
restore), order draft, discovery.

## Live E2E coverage summary (the 41)

auth reliability (8) — rotation, replay, concurrent-refresh exactly-one-winner,
invalid tokens, logout, /me auth; customer E2E (12) — discovery, detail,
chunked upload (boundary, idempotency, CHUNK_CONFLICT), server page counting,
integer-paise quotes, idempotent placement, UPI checkout, tracking security;
payment (5) — UTR never pays, wrong amount rejected, owner-confirm pays,
duplicate idempotent; merchant (8) — own-shop listing, auth rejection,
cross-shop isolation (owner 404 + operator 403), status reflection, payment
gate to the queue; device protocol (8) — ticket one-time use, heartbeat,
v1 claim/no-double-dispatch, v2 atomic claim + idempotent status, uncertain
outcome preserved, operator resolve, revocation, commands.

## CI

`android-ci` gates every commit: typecheck + lint + the unit suite (live
tier skips without a backend — by design, CI has no SaaS). Release + emulator
workflows unchanged from Phase 14 (verified there: release run 46669336213
success, emulator run 46676337166 2/2 instrumentation) and re-run on this
branch via tags.

# Testing Strategy

## 1. Levels (as implemented)

| Level | Scope | Where it runs | Status |
|---|---|---|---|
| **Pure-logic unit tests** (`node --test`, 130 tests) | API contracts, HTTP transport (timeout/retry/errors), auth session store, checkout state machine, print configuration (ranges/classification), order-draft store, discovery filters, geo math, upload validation, status tone/normalizers, admin/merchant/devices/notifications APIs | Local + `android-ci` on every push/PR | Implemented, green |
| **Type safety** (`tsc --noEmit`, both configs) | Whole app + strict test config (noUncheckedIndexedAccess in tests) | Local + CI | Implemented, green |
| **Lint** (`eslint` @react-native config) | Whole app | Local + CI | Implemented, green |
| **Native build** (`gradle assembleDebug/Release`) | Android artifact | GitHub Actions (`android-release.yml`) | Implemented (workflow), results on push |
| **Instrumentation / UI automation** | Emulator flows (login, upload, checkout) | `android-emulator-tests.yml` | Workflow defined; execution requires repository Actions with KVM-enabled runners (see RELEASE_BLOCKERS) |
| **Physical device pass** | Small/standard/large screens, keyboards, dark mode | Manual, per RELEASE_GUIDE checklist | Not yet executed (no device in this environment — see QA_REPORT) |

## 2. What the unit suite guarantees

- No fabricated state: unknown server values degrade to `unknown` in
  every contract (orders, payments, documents, devices, notifications,
  admin roles — all tested).
- Money is never computed client-side; quotes and totals are validated
  shapes only.
- Checkout idempotency: exactly one order creation per attempt; retry
  re-initiates payment without re-creating (tested).
- Page-range math: overlap/out-of-bounds/invalid detection, mixed-mode
  classification, copies multiplication (tested).
- Session: all restore paths (no token / valid / rejected / transient)
  and sign-out resilience (tested).
- Payment verification exhaustion → `pending-verification`, never
  success (tested).

## 3. Test doubles policy

Unit tests use scripted fake transports and services only (standard
test doubles). **There is no mock data layer in the product**: screens
render server data or honest loading/empty/error states.

## 4. Continuous verification

`android-ci.yml` runs typecheck + lint + unit tests on every push and
PR (green on every phase commit — see PHASE_PROGRESS). Native build and
emulator workflows are triggered separately (Phase 13 workflows).

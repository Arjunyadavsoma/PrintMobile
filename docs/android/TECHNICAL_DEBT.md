# Technical Debt Register

Debts are recorded when discovered, not after they cause incidents. Each item
lists its risk and mitigation. Items are resolved by referencing the register
entry in the resolving commit.

## TD-001 — Printelyx SaaS source repository not connected

- **Risk:** Every backend endpoint the app consumes is defined by contract
  from product requirements, not from verified source. Real request/response
  shapes may differ, breaking integrations silently.
- **Mitigation:** All network access goes through one typed API layer
  (`src/services/api/`) with a single adapter boundary; every endpoint is
  listed in `API_INTEGRATION_MATRIX.md` with a verification status column.
  Adapting a shape is a one-file change.
- **Status:** Open until the SaaS repo is connected.

## TD-002 — No live backend / credentials in this environment

- **Risk:** Screens cannot be demonstrated against real data; there is a
  temptation to mock success.
- **Mitigation:** Prohibited by the brief and by convention: the app ships
  with no mock data layer. Empty, error, and offline states are the tested
  default experience when the backend is unreachable. Environment base URL
  is configurable (`APP_API_BASE_URL`).

## TD-003 — Android SDK not available in the local environment

- **Risk:** Native compilation errors discovered only in CI.
- **Mitigation:** Local gates are TypeScript compilation, ESLint, and
  pure-logic unit tests; native `assembleDebug`/lint run in GitHub Actions
  workflows (`android-emulator-tests.yml`, `android-release.yml`) so failures
  surface automatically on push. CI results are recorded per phase.

## TD-004 — Payment verification flow depends on undocumented webhooks

- **Risk:** Client may treat a cancelled or pending payment as success.
- **Mitigation:** Checkout only shows success after a server verification
  call returns a verified state; pending is a distinct, honest state. No
  payment SDK is bundled until the real gateway is confirmed (TD-001).

## TD-005 — PrintEXE protocol details unverified

- **Risk:** Device pairing/job states could be invented incorrectly.
- **Mitigation:** Phase 9 implements only a read-only device/job status
  surface driven by API responses; no remote control commands. Protocol
  facts (device tokens, Socket.IO dispatch, SHA-256 verification) are
  recorded in `PRINTEXE_INTEGRATION.md` as *to verify*, not as implemented.

## TD-006 — Push notification delivery needs FCM credentials

- **Risk:** Notification center works, but push delivery cannot be tested
  end-to-end.
- **Mitigation:** Registration endpoint call is implemented and unit tested
  at the service layer; delivery verification is a release blocker tracked in
  `RELEASE_BLOCKERS.md`.

## TD-007 — Release signing not configured

- **Risk:** AAB cannot be produced signed.
- **Mitigation:** CI signs only when repository secrets are present
  (`KEYSTORE_BASE64` et al.); unsigned debug builds verify the pipeline.
  Documented in `RELEASE_GUIDE.md`.

## TD-008 — Historical architecture numbers in the brief are unconfirmed

- **Risk:** Planning against ~50 screens / 124 routes / 28 models that may
  not exist anywhere reachable.
- **Mitigation:** Phase 0 audit recorded the discrepancy; all decisions are
  based on the actual repository contents, per the brief's own instruction.

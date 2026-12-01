# Phase 14.2 — Environment and API Client

## Environment configuration

| Environment | API origin | Notes |
|---|---|---|
| Emulator + local dev | `http://10.0.2.2:3000` | `10.0.2.2` is the Android emulator alias for the host's loopback (verified convention); `localhost` inside the emulator is the emulator itself |
| Physical device + local dev | `http://<LAN-IP>:3000` | The host's LAN IP; both on the same network |
| Staging | staging origin (HTTPS) | |
| Production | `https://…` (HTTPS only) | Set via the in-app Server setting; `__DEV__` builds may use http for local development only |

The API base URL stays user-configurable (Server settings, persisted on
device) — never compiled in. Presets are documented in
`src/config/env.ts` (`ENVIRONMENT_PRESETS`) and `isProductionSafeUrl`
enforces HTTPS for production use.

## API client (post Phase 14.1 verification)

- Typed requests/responses through the canonical `saas/` layer.
- Timeouts: 15 s default; `timeout` AppErrors never fake success.
- Cancellation: AbortController on every request.
- Safe retries: GET retried once after transient failures; **mutations
  are never auto-retried** (the SaaS has no Idempotency-Key mechanism —
  order/payment/upload idempotency is server-defined by order tokens,
  chunk checksums, and place-order semantics).
- Auth headers: `Authorization: Bearer` + `X-Order-Token` per-order access.
- Correlation: every request carries a client-generated `X-Request-Id`
  (the SaaS echoes it as `x-request-id`).
- Structured error parsing: SaaS `{success:false, error:{code,message,details}}`
  → `AppError {kind, code, details}` — distinct kinds for
  unauthorized/validation/rate-limit/not-found/conflict (PRICES_CHANGED
  keeps the fresh quote in `details`).
- Redacted logging: token/authorization/password keys are masked (tested).
- Expired sessions: 401 surfaces as `unauthorized`; the session store
  (Phase 14.3) refreshes via the rotating refresh token before failing.

## Offline behavior

- NetInfo-backed global banner (online/offline; unknown is never guessed).
- All pricing/payment truth comes from the server — nothing cached.
- No request is claimed successful when offline.

## Idempotency (server-verified only)

| Operation | Server mechanism |
|---|---|
| Upload chunks | index + SHA-256 checksum |
| Place order | orderId + orderToken re-place returns the same refs |
| Checkout | stable `checkout-<orderId>` merchantOrderId, single active attempt |
| Payment submit | existing SUBMITTED/PENDING row returned unchanged |

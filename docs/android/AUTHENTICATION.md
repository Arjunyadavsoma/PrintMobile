# Authentication Architecture

## 1. Overview

The Android app authenticates against the existing Printelyx SaaS auth
infrastructure — it never runs a parallel auth system (brief §1.1). All
flows are implemented against contract v1
(`API_INTEGRATION_MATRIX.md#authentication`) and marked **unverified**
until the SaaS repository is connected (TD-001).

## 2. Flow

```
App start
  → bootstrapApp()            loads persisted settings, registers services
  → session.restore()
      token = storage.getAccessToken()
      no token            → unauthenticated  (sign-in screen)
      auth.getSession() success → authenticated, verified
      401/403                    → token cleared, unauthenticated
      network/server error      → authenticated, verified=false (honest:
                                  token present, server unreachable; surfaces
                                  a "cannot verify" banner)
```

- **Sign-in / sign-up** post credentials; the returned `accessToken` is
  stored and the session cached in memory.
- **Sign-out** calls the server best-effort and *always* clears the local
  token — a network failure can never keep a user signed out-in-limbo.
- **Password reset** never reveals account existence (server contract);
  the confirmation copy is identical for known/unknown emails.
- **Email verification**: unverified users see a resend action calling
  `/auth/email-verification/resend`.

## 3. Token storage and security

- The access token lives in AsyncStorage — the app's private sandboxed
  storage — via the `TokenStorage` port (`src/core/tokenStorage.ts`).
  Passwords are never stored or logged.
- The bearer token is attached by the API client only; screens never
  touch tokens.
- Logger redaction strips `token/authorization/password/...` keys before
  any sink sees them (unit tested).
- Google OAuth: the UI will ship when the backend OAuth contract is
  connected; not faked until then (tracked in
  `EXISTING_FEATURE_MATRIX.md`).
- Biometrics: intentionally not implemented — no supported backend flow
  (brief §7.5); a local biometric check is not authentication.

## 4. Session expiration

- `401` from any endpoint surfaces as `unauthorized`; the next
  app start clears the token via restore's rejected-token path.
- No client-side token refresh exists yet — contract v1 has no refresh
  endpoint; when the SaaS provides one, it plugs into `src/core/http.ts`
  as a single change (TD-001).

## 5. Test coverage (49 unit tests total; auth-related)

| Area | Test file | Cases |
|---|---|---|
| Auth API contract | `tests/services/api/auth.test.ts` | sign-in/sign-out/session shapes, 204, token header, idempotency |
| AuthService delegation | `tests/services/api/authService.test.ts` | endpoint mapping, error mapping |
| Session store | `tests/stores/session.test.ts` | restore (4 paths), sign-in success/failure, sign-out resilience, sign-up, reset |
| Validation | `tests/core/validation.test.ts` | email/password/name rules |
| Registry | `tests/services/registry.test.ts` | pre-registration failure, wiring |

## 6. Role resolution

`Session.user.role` (`consumer | merchant | admin`) drives the root
navigator destination. Roles come from the server session only — the
client never self-assigns roles, and admin surfaces are gated by backend
authorization (brief §3.3), not client checks.

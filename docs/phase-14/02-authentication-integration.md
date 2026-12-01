# Phase 14.3 — Authentication Integration (real SaaS)

Verified against `printshop-saas` source (`src/app/api/v1/auth/**`,
`src/lib/auth/jwt-auth.adapter.ts`). Implemented in
`src/services/api/saas/authApi.ts`, `src/stores/session.ts`, and the auth
screens.

## What the SaaS actually is

- JWT HS256 (iss/aud `printshop-saas`), access token 900 s, rotating
  refresh token 30 d (jti one-time; replay ⇒ 401).
- Two identity spaces: **user JWTs** (`owner | operator | staff | admin`,
  shop-scoped) and **customer JWTs** (role `customer`, minted from Clerk
  Google sessions on the web only).
- The SaaS has **no customer email/password registration** — register
  creates an owner + shop.

## Android implementation

| Flow | Implementation |
|---|---|
| Sign in | `POST /api/v1/auth/login` → access+refresh+`user{role,shopId}`; session store keeps both; refresh token persisted (AsyncStorage), access token memory-only |
| Session restore | stored refresh → `POST /auth/refresh` (rotation) → `GET /api/v1/me` — the server defines the role; rejected refresh ⇒ tokens cleared; transient failure ⇒ honest unauthenticated (token kept for next launch) |
| Auto-refresh | `getAccessToken()` decodes JWT exp and refreshes 30 s before expiry; concurrent refreshes coalesce to one request |
| Register shop | `POST /api/v1/auth/register` — the real owner+shop form (name, email, password, phone, shopName, slug, upiId, address, city, services, paymentMethods); surfaces `EMAIL_TAKEN`/`SLUG_TAKEN` errors |
| Password reset | `POST /auth/forgot-password` (anti-enumeration) + `POST /auth/reset-password` (token entered in-app) |
| Logout | `POST /auth/logout` (best-effort) + local tokens ALWAYS cleared (tested) |
| Roles → routing | `owner|operator|staff` → Merchant app; `admin` → Admin app; otherwise the consumer app runs as a **guest** (no login) — matching the backend's guest order-token model |
| Google sign-in | **Not offered** — Clerk sessions are web-cookie-based; nothing is faked (documented blocker B-1) |
| Biometrics | Not implemented — no backend flow; a local check is not authentication |

## Secure storage review

- Only the rotating refresh token touches disk (app-private AsyncStorage;
  `allowBackup=false` excludes it from platform backups).
- No passwords, service-role keys, payment secrets, or DB credentials —
  they cannot exist client-side in this architecture.

## Role enforcement (verified server-side)

Merchant/admin routes enforce roles at `withAuth`/`withCustomerAuth`;
cross-tenant resources return 404. Client routing is presentation only.
Tested: guest→consumer app; owner→merchant app; admin→admin app;
sign-out always clears state.

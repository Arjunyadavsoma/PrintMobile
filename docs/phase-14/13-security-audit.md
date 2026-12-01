# Phase 14.16 — Security Audit (application)

## Checklist (all verified against the REAL SaaS integration)

| # | Area | Status |
|---|---|---|
| 1 | Secure token storage | OK — only the rotating refresh token (30 d, one-time use) touches AsyncStorage; the 900 s access JWT is memory-only |
| 2 | HTTPS | Production origins only (`isProductionSafeUrl`); cleartext only in the debug manifest overlay for Metro; `usesCleartextTraffic=false` in release |
| 3 | Authentication | Real SaaS JWT HS256 (iss/aud verified) + rotating refresh; replayed refresh jti is rejected server-side |
| 4 | No hardcoded credentials | OK — none in source (reviewed) |
| 5 | No service-role keys | Impossible client-side — the app only ever holds user/merchant JWTs or guest order tokens |
| 6 | No DB credentials | OK — no DB access from the app |
| 7 | No payment secrets | OK — hosted/UPI payment; no gateway SDK or key embedded |
| 8 | No insecure document URLs | OK — all uploads/downloads use the server's chunk pipeline/presigned URLs |
| 9 | Role-based authorization | OK — server-enforced everywhere (`withAuth` role lists, tenant scoping); client routing is presentation only |
| 10 | Server-side validation | OK — contract v1 verified field-by-field against route handlers (zod) |
| 11 | Deep links | OK — `printelyx://` only navigates; `printshop://pair` (PrintEXE) never intercepted; UPI returns never trusted as payment |
| 12 | Sensitive logging | OK — redaction (unit tested); tokens/passwords never logged; pairing tickets shown once |
| 13 | File validation | OK — real type list + 50 MB/200 MB limits + server magic-byte re-validation + chunk SHA-256 |
| 14 | Duplicate checkout protection | OK — server-verified: place-order idempotent refs, single active checkout attempt, idempotent payment submission; no client-invented headers |
| 15 | Session expiration | OK — 401 clears tokens; auto-refresh 30 s before expiry; transient failures never fake a session |
| 16 | Dependency review | js-sha256 (pure), react-native-fs, netinfo added — mainstream; no known advisories introduced; `npm audit --audit-level=high` gate runs in android-release.yml |

## Manifest audit

Permissions: INTERNET, ACCESS_NETWORK_STATE, ACCESS_COARSE_LOCATION (optional,
degrades), CAMERA (optional scanning) — nothing else. `allowBackup=false`,
`exported` explicit, singleTask launch. No WebView is used anywhere.

## Findings

No critical or high client findings. The remaining external blockers are
credentials/infrastructure only (see 16-production-readiness.md).

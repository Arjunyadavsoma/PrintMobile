# Phase 15.4 — Authentication and Session Reliability (LIVE-verified)

## Architecture (verified from the SaaS source + the app's session store)

- **Guest-first customers**: no account, no password — per-order 128-bit
  tokens (`X-Order-Token` header / `/api/v1/o/<token>` paths).
- **Shop staff**: email/password (pbkdf2) → access JWT (900 s) + rotating
  single-use refresh token (30 d, DB-backed state) — the persisted secret.
- Roles: owner | operator | staff (merchant app), admin — verified server-side
  via `/api/v1/me`; the client never self-asserts a role.
- Single-flight refresh in the session store (`refreshing ?? doRefresh`) —
  concurrent requests share one rotation.

## Live verification (tests/live/auth-reliability.live.test.ts, all passing)

| Scenario | Result |
|---|---|
| Owner login returns a real session + role | ✅ live |
| Wrong password rejected, no tokens | ✅ live |
| Refresh rotation issues a new pair | ✅ live |
| **Replaying the consumed refresh token → 401** | ✅ live (DB-backed rotation) |
| **5 concurrent refreshes → exactly 1 winner, 4 clean 401s** | ✅ live — no rotation race, no server errors |
| Invalid refresh token → 401 | ✅ live |
| Logout invalidates the refresh token server-side | ✅ live |
| `/me` without a token → 401 | ✅ live |
| Restore after app restart (boot → refresh → /me) | ✅ unit (session store) + live components |
| Refresh failure clears state, no infinite retry | ✅ unit (restore-with-rejected-refresh clears; transient failures keep the token but never claim a session) |

## Token isolation (unit-verified)

`X-Order-Token` is attached only by guest-order calls; merchant APIs never
carry it, and guest calls never carry the staff bearer token except where the
client attaches both (the SaaS decides per route — withOrderAccess reads
X-Order-Token only). Verified in `tests/services/api/saasContract.test.ts`.

## Remaining gaps

None found in the live tier. The Phase 14 audit's note stands: refresh-token
storage is AsyncStorage (plaintext on-device) — Medium, tracked in
09-security-audit.md with the recommended encrypted-storage upgrade.

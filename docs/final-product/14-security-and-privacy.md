# Security & Privacy

Android audit (Phase 15.9, findings S-1..S-10): all Critical/High fixed +
regression-tested — production host allowlist + HTTPS-only; fail-safe
signing; release variant strips dependency-merged legacy permissions; guest
tracking/payment-quote/upload-status/verify-endpoint defects fixed; 7
manifest security tests. Open (documented): AsyncStorage tokens (S-6,
Medium — move to encrypted storage), FLAG_SECURE (S-8, Low).
SaaS: server-authoritative everything (roles, pricing, page counts, payment
state, job lifecycle); cross-shop 404/403 (live-verified); refresh rotation
single-use with replay rejection; rate limits on auth + uploads; webhook
signature adapters for gateway mode. PrintEXE: DPAPI local secrets,
hash-verifying downloads (from source + its CI tests).
Privacy: print documents are deleted on order completion (filesDeleted —
live-verified); guest identity is a per-order 128-bit token (no PII
required); allowBackup=false so nothing leaves the device in backups.

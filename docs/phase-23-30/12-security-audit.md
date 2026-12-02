# Security Audit (Phase 29 re-verification)

Android (Phase 15 findings S-1..S-10, all Critical/High fixed +
regression-tested): production host allowlist re-verified this phase
(tests/config/env.test.ts — full rejection matrix: cleartext, localhost,
127.0.0.1, 10.0.2.2, private ranges, ::1, unapproved hosts, staging
look-alikes, evil suffixes, malformed, empty + allowlisted-accept);
fail-safe release signing (never silent debug-sign); release variant
strips dependency-merged permissions (7 manifest tests). Open (documented):
AsyncStorage tokens (Medium — encrypted storage upgrade), FLAG_SECURE (Low).
SaaS: server-authoritative pricing/counts/payment state; cross-shop 404/403
(live); single-use refresh rotation; rate limits; webhook signature
adapters; no client-trusted amounts. Payment: UTR submission is never
payment (verified on BOTH local and deployed builds this phase).
Privacy: guest identity = per-order 128-bit token; documents deleted on
completion; no PII required; allowBackup=false. Secrets: none committed
(all generated per environment; token scopes limited; PR-write absent).

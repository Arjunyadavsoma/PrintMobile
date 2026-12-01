# Monitoring & Recovery

Verified recovery paths: concurrent-refresh single-winner (no rotation race);
rejected persisted config cleared at boot (fail-safe unconfigured); idempotent
placement/verification/chunk re-sends (duplicate-safe); uncertain print
outcomes parked for operator resolution (never auto-retried); revoked device
tokens instantly unauthenticated; order tracking survives app restart
(persisted tokens). SaaS-side: structured JSON request logs with correlation
IDs (x-request-id echo — live-verified), cron cleanup endpoints
(expired uploads/pairings — CRON_SECRET-guarded), a payment-events audit
trail, and vitest tiers for the payment/webhook/concurrency paths. A hosted
monitoring/alerting stack is owner-side (hosting).

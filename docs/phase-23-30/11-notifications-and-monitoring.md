# Notifications & Monitoring (honest status)

Notifications: no push infrastructure exists (no FCM registration/token
on Android, no notification HTTP API on the SaaS; notifications rows +
socket.io serve the web dashboards). The Android Alerts screen states
this honestly; customers get live polling-based tracking instead. Polling
is never labeled push. Owner action for push: Firebase project → SaaS
device-registration endpoint → POST_NOTIFICATIONS + channel → deep links
(already exist).

Monitoring: structured JSON request logs with correlation IDs (x-request-id
echo verified live); audit trails (OrderEvent, PaymentEvent, audit log);
cron cleanup + payment reconciliation endpoints (fail-closed 401 — the
failing scheduled workflow is a CRON_SECRET configuration gap, not a code
defect); payment events admin visibility. Hosted alerting = owner-side.
Incident procedures: 18-rollback-and-recovery.md.

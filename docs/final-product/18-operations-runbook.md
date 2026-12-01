# Operations Runbook

- **Recovery**: uncertain print jobs → merchant job panel → resolve
  (completed/failed) — never re-claim. Payment disputes → the order's
  payment-events trail + verify/reject decisions (all audited). Expired
  sessions → users re-login (rotation consumes refresh tokens safely).
- **Cron** (hosted): GET /api/v1/cron/cleanup with Bearer CRON_SECRET —
  expires stale uploads/pairings; verify execution on the hosting plan.
- **Signing key loss**: see docs/phase-15/02-signing.md (backup/rotation).
- **Data**: documents auto-delete on completion; DB backups are the host's
  managed-Postgres feature (Supabase PITR recommended).
- **Incident first checks**: GitHub Actions status → SaaS logs (correlation
  IDs via x-request-id) → the admin analytics surfaces → device heartbeats.

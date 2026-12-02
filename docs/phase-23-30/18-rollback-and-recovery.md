# Rollback & Recovery

Deployment: Vercel instant rollback to the previous deployment (dashboard);
DB migrations on this repo's flow: back up (pg_dump / hosted PITR) →
apply → verify (health + shops + a probe journey) → rollback = restore
backup + redeploy previous build. Order stuck / payment dispute:
OrderEvent + PaymentEvent audit trails + owner confirm/reject actions are
all audited server-side; uncertain print jobs are parked (needs_review)
and resolved explicitly — never auto-retried, so no duplicate prints.
Device revoked: tokens instantly 401; its claimed jobs become
re-dispatchable. Payment callback failure: reconciliation endpoint
(cron) + the payments admin surface. Local recovery (verified live):
duplicate-safe re-sends everywhere; concurrent refresh single-winner;
app-restart session restore. Never: client-declared prices/counts,
silent debug signing, force-push, or rewriting shared history.

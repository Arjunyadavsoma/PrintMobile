# Print Job Lifecycle (the no-duplicate-print rules, live-verified)

After payment confirmation the server builds tasks (planner splits color/B&W
sets per printer capability). A job is `queued` → claimed by ONE agent —
either via `POST /agents/jobs/:id/claim` (v1: rejects a second claim with
403 "already being printed") or via a `printing` status report (v2: an
atomic conditional UPDATE WHERE status='queued' — exactly one winner) → the
device downloads with SHA-256 verification → reports progress; duplicate
(taskId, attempt, status) reports are absorbed idempotently → completed /
failed / **needs_review** (uncertain physical outcome). An uncertain job is
NEVER auto-retried — only the shop operator resolves it explicitly
(`POST /shops/me/jobs/:id/resolve`), which is the reconciliation path after
crashes or spooler ambiguity. Revoking a device cancels its claimed jobs.

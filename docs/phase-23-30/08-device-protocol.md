# Device Protocol (Phase 27.1 reconciliation, source-verified)

Pairing: owner mints a single-use 64-hex ticket (5-min expiry + deep
link) → PrintEXE POSTs /companion/pair → one-time deviceToken (hash stored
with pepper) → heartbeats via Bearer deviceToken. Revocation instantly
401s. Claims — TWO mechanisms, deliberately kept separate (never mixed in
one client flow):
- v1: POST /agents/jobs/:id/claim — second claim → 403 "already being
  printed".
- v2: POST /agents/jobs/:id/status {status:'printing'} — atomic
  conditional UPDATE WHERE status='queued' — exactly one winner.
Both live-verified with a simulated device (labeled simulated — no
physical printer in this environment). Downloads are SHA-256-verified;
duplicate reports absorbed idempotently; uncertain outcomes (needs_review)
park for operator resolution. Upstream device-linking feature (SaaS
8ab9f19 / PrintEXE 4503e1c) added /agents/register auth + /agents/me;
compatibility re-verified live after the change.

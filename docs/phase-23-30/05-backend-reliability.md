# Backend Reliability (Phase 24 evidence)

Order state machine (`ALLOWED_ORDER_TRANSITIONS` + canTransitionOrder):
every legal/illegal transition + unknown-status + arbitrary-string inputs
locked by `packages/core/src/domain/order-transitions.test.ts` (4 tests,
in-repo, on phase-16/saas-reliability @ 2134dde) — the P2 regression that
still 500s on the deployed main build (verified live by the probe:
"merchant start → Internal server error").

Lifecycle chain (P1/P1b): fixed + verified — processing records
`auto_extracted` (C5 gate trusts server-extracted counts), checkout
repricing updates price WITHOUT resetting file status, paid+accepted orders
build the expected queued print tasks. Idempotency verified: placement,
chunk re-sends, duplicate confirm-payment (deterministic txnId + UNIQUE
constraint), duplicate status reports (taskId, attempt, status) absorbed.
Payment safety: client UTR never pays (SUBMITTED until owner confirm);
cross-shop 404/403; declared-amount mismatch rejected. Concurrency:
refresh rotation single-winner; device claim exactly-once (v1 403 + v2
conditional UPDATE). Error envelopes `{success, error:{code,message}}`
consistent; rate limits on auth + uploads.

# Phase 15.7 — PrintEXE / Device Protocol Integration (LIVE-verified, simulated device)

## Scope labeling (honest)

- **SaaS-side protocol**: verified LIVE (real route handlers, real DB).
- **Device side**: driven by a **simulated device** (plain fetch following
  the exact protocol) — the real PrintEXE is a Windows/.NET app that cannot
  run in this Linux sandbox. This proves the protocol contracts; it does
  NOT prove the Windows client binary behaves identically.
- **Physical printing**: NOT verified — no printer hardware exists here.

## Verified protocol (tests/live/device-protocol.live.test.ts — all passing)

| Scenario | Result |
|---|---|
| Pairing ticket is 64-hex, single-use, deep-link form | ✅ live |
| Reusing a consumed ticket → rejected | ✅ live |
| Device pairs → one-time deviceToken (shown once) | ✅ live |
| Heartbeat with device token (Bearer) | ✅ live; without token → 401 |
| **v1 claim: first succeeds; re-claim → 403 "already being printed"** (no duplicate physical printing) | ✅ live |
| **v2 printing report atomically claims queued→printing** | ✅ live |
| **Duplicate (taskId, attempt, status) report absorbed — never double-applied** | ✅ live |
| **Uncertain outcome (needs_review) preserved; a claim is NOT an automatic retry** | ✅ live — the operator-reconciliation-only rule holds |
| Operator resolves the uncertain job explicitly | ✅ live |
| Revoked device token → immediate 401 | ✅ live |
| Merchant command (refresh_printers) accepted for a live device | ✅ live |
| One-device entitlement (multi_device) enforced by the plan | ✅ live |

## SaaS-side findings (its repo is authoritative — not changed here)

The live tier surfaced a chain of SaaS-side defects. None are app bugs; all
are worked around at the data level in the LOCAL bring-up only
(`tools/local-saas/fix-data.mjs`), and should be reported/fixed upstream:

1. **P1 (lifecycle)**: the processing update never sets `pageCountSource`,
   so a real auto-extracted count keeps the created row's `placeholder`
   source. The C5 checkout gate then demands shopkeeper confirmation, and
   the page-count-confirm + checkout paths set file status `pending` —
   which the task builder (only accepts `ready`) skips. Net effect in the
   unpatched SaaS: **confirmed orders can end up with zero print jobs**.
   Local trigger restores the intended `auto_extracted` semantics.
2. **P2 (robustness)**: `canTransitionOrder` does
   `ALLOWED[from].includes(to)` with no guard — orders in `payment_submitted`
   or `queued` crash it with a 500 (verify-payment / start on those states).
3. **P3 (seed)**: every shop's `ownerUserId` is the literal `'seed'` —
   seeded owners get 404 from `/shops/me`.
4. **P4 (seed)**: `paymentProvider: 'manual-upi'` is not in the payment
   registry (phonepe/paytm/googlepay/razorpay/toropay) — checkout 500s for
   seeded shops until switched (the UPI deep-link adapter is `googlepay`).

## PrintEXE source-level compatibility (repo `Arjunyadavsoma/PrintEXE` @ 9b514f2)

Phase 14 verified the shared SaaS routes changed backward-compatibly
(`companion/pair` internals, `shop-snapshot` optional cursor, `auth/refresh`
additive error codes); Phase 15's live run exercised the current contract
end-to-end. PrintEXE's own changes since are test infrastructure and
diagnostics — no protocol, endpoint or event changes.

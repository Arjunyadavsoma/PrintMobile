# Order Lifecycle

## 1. Statuses (contract v1, from the product brief)

```
pending ──▶ accepted ──▶ processing ──▶ ready ──▶ completed
   │           │
   │           ├──▶ rejected        (shop refused, with reason)
   └──────────┴──▶ cancelled       (customer or shop cancelled)
```

- The lifecycle mirrors the brief's merchant queue tabs:
  New(pending) / Accepted / Processing / Ready / Completed / Rejected /
  Cancelled.
- The client renders whatever the server reports; unknown server values
  degrade to `'unknown'` ("Status unavailable") — no invented
  intermediate states.
- `paymentStatus` is an independent axis
  (`pending | succeeded | failed | refunded`).

## 2. Where each status appears

| Surface | Behavior |
|---|---|
| Order details (B10) | Timeline from `order.timeline[]`; pull-to-refresh; Phase 7 adds auto-polling |
| Order confirmation (B9) | Shows verified payment + order state only |
| Merchant queue (C2, Phase 8) | Tabs per status with server-side authorization |
| Admin monitoring (D4, Phase 10) | Global list, read-only |

## 3. Client-side transitions

The client performs only two order transitions, both validated
server-side:

1. **Create** — `POST /orders` (idempotent).
2. **Cancel** — `POST /orders/{id}/cancel` while `pending`/`accepted`
   (server may refuse; the refusal is surfaced honestly).

Every other transition (accept/reject/print/ready/complete) belongs to
the merchant and is backend-authorized.

## 4. Timeline events (contract)

`order.timeline[] = { status, at, note? }` — rendered in order; the last
event is "current". Empty timelines render the order status as a single
current event (never a fabricated history).

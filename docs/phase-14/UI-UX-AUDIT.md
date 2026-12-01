# Phase 14.13 — UI/UX Quality Audit (screen-by-screen)

Method: every implemented screen re-reviewed for the real contracts. The
established Printelyx design system (Phase 2 tokens + 26 components) is
preserved — no redesign.

## Audit results

| Screen | Data source | States (loading/empty/error/offline) | Notes |
|---|---|---|---|
| Onboarding | local | — | persisted completion |
| Shopkeeper sign-in / register shop / forgot-reset | `/api/v1/auth/*` | field validation, server errors (EMAIL_TAKEN, SLUG_TAKEN…), busy | register = real owner+shop form |
| Home / Discover | `/api/shops/nearby` | skeletons, empty, error+retry, offline banner, page-based load-more | real radius chips 1–25 km; distance server-computed; no fabricated ratings |
| Shop details | `/api/v1/shops/[slug]` + discovery payload | loading, error, retry | acceptingOrders gates the CTA; privacy timings shown from server |
| Upload | chunked `/s/[slug]/uploads/*` | per-file progress, failed+retry, needs-review (page count unextractable) | real 50 MB/200 MB/type limits |
| Configure | `PUT /s/[slug]/specs` | save errors surfaced; spec defaults server-mirrored | colorPages/skipPages mixed model |
| Price summary | `POST /s/[slug]/quote` | quote error+retry, warnings, rule-missing honesty | paise → INR formatting (tested) |
| Checkout | place + checkout + UTR submit | PRICES_CHANGED re-quote; payment window expiry; submitted ≠ paid | UPI intent + honest "payment submitted" |
| Order tracking | `GET /o/[token]` | unknown-token 404, polling while active, cancel pre-printing | 13 real statuses |
| Orders (guest) | local tokens + live tracking | empty (first run), error, dead-token cleanup | honest guest model |
| Alerts | none (no API) | explicit honest notice | replaced fake notification center |
| Profile | session store | guest vs signed-in | role-aware links |
| Merchant dashboard/queue/details/profile/analytics/payment-events/devices/jobs | `/shops/me/*` | skeletons, empty, transition errors, entitlement errors | owner-only actions flagged |
| Admin overview/shops/orders/payments/audit | `/admin/*` | skeletons, empty, error | read-only monitoring; no user-list API (audit log instead — honest) |

## Conventions preserved

Touch targets ≥ 44 dp, one primary action per screen, roles/labels on all
interactive controls, dark mode across all surfaces, skeletons (no spinners
except blocking modals), pull-to-refresh on data screens, debounced search.

## Fixed during this phase

- Removed every remaining "payment success" implication from submitted
  states (payment_submitted labeled "under review").
- Every money display now routes through `formatPaiseAsINR` (en-IN grouping,
  paise-exact, tested) — no ad-hoc ₹ strings.

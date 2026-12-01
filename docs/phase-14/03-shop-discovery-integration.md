# Phase 14.4 — Shop Discovery Integration (real SaaS)

Verified against `printshop-saas` src/app/api/v1/shops/route.ts,
src/app/api/shops/nearby/route.ts (NOT under /v1), src/app/api/v1/shops/[slug]/route.ts.

## What Android consumes now

| Purpose | Endpoint | Verified behavior |
|---|---|---|
| Nearby/search feed | `GET /api/shops/nearby?lat&lng&radius&search&openNow&service&sort&page&limit` | server-side distance (`distanceKm`, 2 dp), `openStatus`, `acceptingOrders`, `queueCount`, `waitMinutes`, `availableServices`, `pricingSummary {bwA4PerPage, colorA4PerPage, minOrderValue}` (all paise); page-based pagination (`page`, 1-based, `limit` ≤ 50, `pagination.hasNext`) |
| Shop list (fallback) | `GET /api/v1/shops?q&limit&offset` | offset pagination |
| Shop info | `GET /api/v1/shops/[slug]` | name, upiId, paymentProvider, pricingConfig, privacy (link expiry 900 s, auto-delete after pickup) |

## Implemented in Android

- `useShopsFeed` — real page-based pagination with superseded-request
  guards; refresh; load-more.
- Home + Discover — search (debounced), **real radius options 1|3|5|10|25 km**,
  open-now, service filters from the SaaS allowlist (`bw_print`,
  `color_print`, `a3_print`, `scan`, `laminate`, `binding`, `photo_print`),
  sort `nearest|name`.
- Location (optional): coarse permission + single position fix;
  **without coordinates the sort falls back to `name`** (the SaaS rejects
  `nearest` without coords) and browsing continues unfiltered.
- Shop details — slug-based; display data from the discovery payload plus
  `GET /shops/[slug]` (privacy + pricing config). Directions deep-link
  uses server-provided coordinates. `acceptingOrders=false` disables the
  order CTA with an honest note.
- Nothing fabricated: the SaaS has **no ratings** (`rating` is always
  null) — the app renders no rating UI at all.

## Honest gaps

- Shop details opened via a bare deep link (no discovery payload) show
  the fields `GET /shops/[slug]` actually provides and omit the rest.
- Reviews/ratings: not offered anywhere (no backend).
- Map view: deferred (see docs/android/KNOWN_LIMITATIONS.md); external
  directions deep-links are provided instead.

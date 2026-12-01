# Existing Feature Matrix

Status legend:

- **Build** — implemented in this repo during the listed phase.
- **Contract** — app side implemented against a documented API contract;
  backend endpoint not yet verified against real Printelyx SaaS source.
- **Blocked** — cannot be truthfully implemented until the SaaS repository,
  backend credentials, or PrintEXE source is connected. Documented, not
  faked.

## Module A — Application foundation

| Screen | Phase | Status |
|---|---|---|
| A1 Splash | 3 | Build |
| A2 Onboarding | 3 | Build |
| A3 Authentication (sign-in, sign-up, forgot/reset, email verification, logout) | 3 | Contract (auth endpoints) |
| A4 Role resolution | 3 | Contract (role field from session) |

## Module B — Consumer experience

| Screen | Phase | Status |
|---|---|---|
| B1 Consumer home (search, nearby, recent orders) | 4 | Contract (shop/feed endpoints) |
| B2 Shop discovery (filters, sorting, map/list) | 4 | Contract |
| B3 Shop details (services, pricing, hours, directions) | 4 | Contract |
| B4 Document upload (picker, progress, validation, retry) | 5 | Contract (upload pipeline) |
| B5 Printing configuration (color, mixed ranges, paper, copies) | 5 | Build + Contract (price recalculation) |
| B6 Document preview (thumbnails, page ranges) | 5 | Contract (page data from backend) |
| B7 Price summary | 5 | Contract (server-authoritative totals) |
| B8 Checkout | 6 | Contract (payment init + verification) |
| B9 Order confirmation | 6 | Contract |
| B10 Order tracking (timeline, polling) | 7 | Contract |
| B11 Order history | 7 | Contract |
| B12 Notifications (center, prefs, deep links) | 7 | Contract (push registration) |
| B13 Consumer profile | 7 | Contract |
| B14 Support | 7 | Build (static help) + Contract (ticket history) |

## Module C — Merchant experience

| Screen | Phase | Status |
|---|---|---|
| C1 Merchant dashboard | 8 | Contract (stats endpoints) |
| C2 Order queue (tabs by status) | 8 | Contract |
| C3 Order details (accept/reject/status transitions) | 8 | Contract |
| C4 Document management (secure downloads) | 8 | Contract (presigned URLs) |
| C5 Printing queue | 9 | Contract (device job states) |
| C6 Printer management (pairing, status) | 9 | Contract (PrintEXE protocol) |
| C7 Shop profile management | 8 | Contract |
| C8 Pricing management | 8 | Contract |
| C9 Merchant analytics | 8 | Contract |
| C10 Merchant settings | 8 | Build + Contract |

## Module D — Admin experience

| Screen | Phase | Status |
|---|---|---|
| D1 Admin overview | 10 | Contract (platform stats) |
| D2 Shop administration | 10 | Contract |
| D3 User administration | 10 | Contract |
| D4 Order administration | 10 | Contract |
| D5 Payments and disputes | 10 | Contract |
| D6 System configuration | 10 | Blocked (no platform config API exists in repo; screen renders read-only notice) |

## Cross-cutting capabilities

| Capability | Phase | Status |
|---|---|---|
| Design system (tokens, dark theme, components) | 2 | Build |
| Centralized typed API layer | 1 | Build (endpoints unverified) |
| Page-range / pricing display logic + unit tests | 5 | Build |
| Offline/connectivity handling | 11 | Build |
| Deep links | 11 | Build (scheme registered) |
| Location permission + fallback | 11 | Build + Contract (geocoding) |
| Camera capture | 11 | Build (image picker integration) |
| Push notifications | 7/11 | Contract (FCM credentials required) |
| Biometric auth | — | Blocked by design: no supported backend flow; not implemented locally (see KNOWN_LIMITATIONS) |
| PrintEXE device control | 9 | Blocked for control commands; status surface is Contract |
| Play Store release artifacts | 13 | Build (CI), signing Blocked (no credentials) |

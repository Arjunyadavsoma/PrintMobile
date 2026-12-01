# Merchant Workflow (live-verified)

Owner/operator login (pbkdf2 + rotating refresh tokens, DB-backed) → shop
resolved server-side from the JWT (`/shops/me/*` scopes every query by
shopId — UI hiding is never the authorization) → own-shop orders, payment
verification (confirm-payment for UTR-submitted orders — the counter path
verify-payment remains for off-platform), page-count confirmation (C5
anti-fraud gate), start/ready/complete lifecycle, device management
(pairing tickets, commands, revocation), job queue monitoring, pricing
configuration (rates are REQUIRED for checkout-side pricing — shopkeeper
onboarding via PATCH /shops/me). Cross-shop access is invisible (owner 404 /
operator 403 — live-verified). Confirmed payments are immediately reflected
in the customer's tracking view; unpaid orders never reach the print queue.

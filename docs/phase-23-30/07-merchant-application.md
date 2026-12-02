# Merchant Application (Phase 26 evidence)

Deployed-build onboarding verified END-TO-END by the probe: register
(owner + shop + slug + UPI + address) → login (session tokens) → pricing
configuration via PATCH /shops/me (deterministic A4 rates) → orders
visible → page-count confirmation → UTR confirm-payment → job list.
Isolation: every /shops/me query scopes by shopId from the JWT
(live-verified: foreign order 404, operator-role 403). The merchant
accept/start lifecycle works on the FIXED branch (42/42) and fails with
HTTP 500 on the deployed main build (P2 — see 05). Uncertain print
outcomes are resolved explicitly by the operator (resolveJob), never
auto-retried. Registration never creates a customer account — the
register contract returns an owner session + shop.

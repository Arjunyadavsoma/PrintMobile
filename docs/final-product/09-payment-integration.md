# Payment Integration (live-verified model: manual UPI + UTR)

The product's payment model: the server creates UPI payment instructions
(upi://pay? deep link + QR payload from the shop's UPI ID via the deep-link
adapter) — the customer pays in their UPI app and submits the 12-digit UTR as
evidence; the shop OWNER verifies it server-side (`confirm-payment`), which
alone transitions the order to paid. Live-verified: UTR submission keeps the
payment SUBMITTED (never paid from a client claim); wrong declared amounts
are rejected; duplicate verification is idempotent (deterministic txnId +
UNIQUE constraint); unpaid orders never dispatch. An external gateway
sandbox (PhonePe/Razorpay) requires owner credentials (RE-05) — the SaaS
carries PhonePe webhook adapters + signature verification for that path.

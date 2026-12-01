# Phase 14.17 — Known Limitations (honest inventory)

| Area | Limitation | Why |
|---|---|---|
| Signed-in customer history | Not available on Android | The SaaS mints customer JWTs only from Clerk Google sessions on the web (cookie-based, web-only); Android uses the guest order-token flow + on-device token history |
| Push notifications | Not available (none in the SaaS) | No FCM/APNs/web-push exists server-side; the Alerts tab states this honestly; live status comes from order polling |
| Socket.io realtime | Not integrated | The realtime proxy (`/?XTransformPort=3003`) breaks the socket handshake in production (PrintEXE's own field report); REST polling is the supported path — same channel production PrintEXE uses |
| Razorpay hosted checkout | Wired but sandbox-unverified | The checkout response carries gateway fields; verification needs gateway credentials (R-1/RE-05) |
| Ratings/reviews | Not shown | The SaaS has no ratings (`rating` is always null) — no fabricated stars |
| Map view | Directions deep-links only | Native maps dependency deliberately deferred (ADR-1) |
| Biometric unlock | Not implemented | No backend flow; a local check is not authentication |
| Pricing-rule editing | Web dashboard only | The mobile app surfaces payment events + shop profile; pricing rules live in the shop's web dashboard (pricingConfig) |
| Upload resume across restarts | Re-pick on failure | Session-scoped uploads (the server supports resumption via session status — the in-session gap recovery is implemented) |
| Guest history is device-local | Deleting the app deletes it | Real server model: guest orders are keyed by per-order tokens only |
| Emulator/physical-device E2E | Not executed here | No running SaaS instance in this environment (staging URL required, R-1); the real Gradle build IS executed (see 14) |

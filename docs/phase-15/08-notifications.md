# Phase 15.8 — Notifications and Deep Links

## Notifications: honest status — NO push infrastructure exists

- The Android app has **no FCM registration, no push token, no notification
  permission request, and no gateway credentials**. The SaaS has **no
  notification HTTP API** — realtime is socket.io (web only).
- The app's Alerts screen states this honestly and points customers at live
  order tracking (15 s polling while an order is active, AppState-aware).
  Nothing fabricates notification history.

## Required owner actions (if push is wanted)

1. Create a Firebase project + Android app; add `google-services.json` (or
   FCM v1 credentials server-side).
2. Add a device-token registration endpoint + per-shop message fan-out in
   the SaaS (its notifications table already exists server-side).
3. Android: POST_NOTIFICATIONS runtime permission (API 33+) + a notification
   channel + deep-link tap-through (the `printelyx://` scheme already
   handles routing).

## Deep links — verified

- Scheme `printelyx://` registered in the manifest
  (VIEW/DEFAULT/BROWSABLE, single exported activity) — enforced by
  `tests/security/manifest.test.ts`.
- Route table (`src/navigation/linking.ts`): onboarding, auth, account,
  merchant, consumer shop flow, order details/confirmation.
- **Authorization model**: an order deep link (`order/:orderId`) still
  requires the order's 128-bit token (possession is the credential — the
  same rule the SaaS enforces on every `/o/<token>` route). A crafted link
  without the token shows nothing: there is no cross-user order access.
- Logout cleanup: no push tokens exist to clean; order tokens are
  per-device guest data and are cleared with app data (no account state
  survives logout beyond the session store's explicit clearing).

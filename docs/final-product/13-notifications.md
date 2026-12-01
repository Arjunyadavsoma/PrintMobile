# Notifications (honest status)

No push infrastructure exists end-to-end: the Android app has no FCM
registration/token/permission; the SaaS has no notification HTTP API (its
realtime is socket.io, web-only; notifications rows exist server-side for
the web dashboard). The app's Alerts screen states this honestly and
customers get live order tracking instead (15 s polling while active,
AppState-aware). To add push (owner actions): Firebase project → device
registration endpoint in the SaaS → POST_NOTIFICATIONS + channel on Android
→ tap-through deep links (the printelyx:// routes already exist).

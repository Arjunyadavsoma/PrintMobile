# Customer Application (Phase 25 evidence)

Guest-first ordering (no account), token-secure tracking, and every
configuration surface verified live (42-test tier + deployed probe):
discovery (list/detail, real DB rows), upload (chunked + idempotent),
server page counting, mixed B&W/color page modes, sides/copies/paper
types, server quote in integer paise (400 = 2×200 verified), UPI
deep-link + QR checkout, UTR submission (SUBMITTED — never self-paid),
owner-only payment confirmation, live tracking with the nested
{order, shop, files, tasks, upiIntentUrl, payment} payload — status
vocabulary case-normalized (SUBMITTED/CONFIRMED handled case-insensitively
in the deployed probe; fixed a real casing bug here during Phase 23).
The empty/error states show retry actions, not fabricated data; the
Alerts screen states honestly that push notifications don't exist yet.

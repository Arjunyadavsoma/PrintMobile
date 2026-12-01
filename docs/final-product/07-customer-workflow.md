# Customer Workflow (live-verified end to end)

Guest-first (no account): discover shops (list + detail) → upload (2 MiB
chunks + sha256, idempotent re-sends, CHUNK_CONFLICT on divergent bytes) →
server parses the PDF (page count NEVER client-declared) → print config
(B&W/color/mixed per page, copies, sides, ranges — validated) → server quote
(integer paise, rule-matched) → place order (idempotent, pickupCode) →
checkout (UPI deep-link intent + QR; amount == server total) → submit UTR →
owner confirms (a client UTR alone NEVER pays an order) → live tracking by
128-bit order token (wrong/foreign tokens 404; status/payment/files/events).
Every arrow verified against a real backend in tests/live/ (41 tests).

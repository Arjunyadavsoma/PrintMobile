# Performance & Reliability (measured, not assumed)

Measured this phase against the DEPLOYED Vercel instance (cold-ish serverless,
public network): health 1.67s; shops list 2.02s; full guest journey steps
0.25–0.72s each (register+shop 0.72s, upload init 0.25s, tracking 0.27s);
complete journey incl. processing ≈ 40–60s wall (dominated by server-side
processing + polling intervals). Local instance (warm dev server): request
steps 2–30ms (Phase 15 timings), full 42-test live suite ≈ 7 min serial.
Reliability paths verified live: idempotent placement/chunks/payment
confirmation; duplicate device claims rejected (v1 403, v2 atomic single
winner); concurrent refresh single-winner; uncertain print outcomes parked;
revoked devices instantly 401; tracking survives restarts. Not executed
here: formal load testing (owner-side on real infrastructure).

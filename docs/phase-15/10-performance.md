# Phase 15.10 — Performance and Reliability (code-level audit)

No profiling hardware is available (no physical device, no Android profiler
traces outside CI); this is a source-level audit with the relevant runtime
characteristics verified by the live E2E suite.

## Memory

- **Uploads are chunked**: the chunk uploader reads 2 MiB slices from disk
  (`RNFS.read(path, length, offset)`) — a 50 MB document never enters memory
  whole (cap: 50 MB/file, 200 MB/order — the SaaS's own limits).
- **Page counting and PDF geometry are server-side** — the client never
  parses or renders PDFs for pricing; previews use server-generated assets.
- **Lists are virtualized** (`FlatList`) in every list surface (consumer
  discovery/orders/uploads, merchant and admin lists).

## Network behavior

- **Retries are bounded**: idempotent GETs retry exactly once (500 ms
  backoff) — non-GETs never auto-retry (order-token and checksum-based
  idempotency is the backend's job); the chunk uploader re-sends a chunk
  once with fresh bytes, then surfaces the error honestly.
- **Polling is bounded**: order tracking polls every 15 s only while the
  order is active, pauses on AppState background, stops on terminal
  statuses. No other polling exists.
- **Timeouts**: 15 s per request; upload chunk transport follows the same
  default.
- **Cold start**: boot() loads persisted settings once; services register
  lazily; no blocking work on the UI thread (all I/O is async; stores are
  plain zustand with no synchronous storage reads).

## Verified at runtime (live tier)

The full E2E suite (41 tests incl. a >2 MiB two-chunk upload, quote,
checkout, tracking, device claim) ran serially in ~36 s against a dev-mode
Next.js server — request/response latency was dominated by dev-server
compilation, not the app. CI build + emulator evidence from Phase 14
(boot smoke <120 s incl. metro) stands.

## Follow-ups (optional, not blockers)

- FLAG_SECURE on payment screens (see 09-S-8).
- Encrypted token storage (see 09-S-6).
- A CI profiling step (macrobenchmark) once a physical device is available.

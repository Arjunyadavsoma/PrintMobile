# Phase 14.10 — PrintEXE Device Protocol (real SaaS + PrintEXE source)

Verified against the SaaS device routes AND the PrintEXE C# client
(`/home/z/my-project/PrintEXE/src/PrintShopCompanion.Infrastructure/**`,
contract source `printshop-saas/src/lib/contracts/companion.ts`, CONTRACT_VERSION 1.2).

## What Android implements (merchant surface)

| Surface | Endpoint | Verified behavior |
|---|---|---|
| Device list | `GET /api/v1/shops/me/devices` | id, name, isOnline/isEnabled, lastSeenAt, printerName, version, os |
| Commands | `POST …/devices/[id]/commands` | real command set: refresh_printers, test_print, diagnostics, pause, resume, cancel_job, retry_job; 5-min TTL; DeviceCommand statuses requested→delivered→…→succeeded/failed/outcome_unknown |
| Rename / disable / revoke | `PATCH`/`DELETE …/devices/[id]` | owner-only; revoke requeues the device's queued jobs |
| Print queue | `GET /api/v1/shops/me/jobs?status=` | all 12 real job statuses; per-job device name, attempts, lastError |
| Job resolution | `POST …/jobs/[jobId]/resolve` | ONLY from needs_review/uncertain; `completed` marks file printed, `failed` increments attempts — never requeues |
| Pairing | `POST /api/v1/companion/pairing/begin` | 64-hex single-use ticket (5 min) + `printshop://pair?ticket=…&shop=…` deep link — exactly what PrintEXE's MagicLinkPairingService consumes |

## Protocol facts honored (from the C# source)

- Devices authenticate with opaque 64-hex Bearer tokens (hash-stored, shown once).
- Heartbeat cadence 15 s; offline when > 90 s (server sweep) — the app displays
  the server's `isOnline`/`lastSeenAt` and never guesses.
- Job lifecycle: `queued → dispatched → printing → completed|failed` with
  `uncertain`/`needs_review` as first-class outcomes the shopkeeper resolves —
  the app resolves them via the endpoint above and never auto-retries.
- Exactly-once safety is server-owned: atomic conditional updates, 60 s leases,
  24 h status-report idempotency, `(taskId, attempt, status)` cache.
- REST polling is the supported delivery path (production PrintEXE runs the
  HTTP fallback poller always; socket.io is an optimization behind the Caddy
  port transform — Android intentionally uses REST, documented as B-3).

## Deep-link note

`printshop://pair` is PrintEXE's scheme (Windows side). The Android app
displays the pairingUrl/ticket for the shopkeeper to use on the PC — it does
not register or intercept PrintEXE's scheme.

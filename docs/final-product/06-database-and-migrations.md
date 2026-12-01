# Database

Prisma schema with 34 tables (Shop, User, Order, PrintFile, PrintSpec,
PrintJob, PrintAgent, PairingTicket, Payment, OrderEvent, AuditLog, RefreshToken
...). Phase 16 verified against a real PostgreSQL 16 instance: schema push,
seed, and the full live E2E flow. The Phase 16 fix branch repairs the
confirmed-order → print-task chain (pageCountSource on processing success,
checkout reprice no longer clobbers file status, transition-map guard).
Concurrent-refresh rotation (exactly-one-winner) and no-double-dispatch claims
are live-verified. The SaaS's own vitest suite: 1301 passing, 32 skipped
(PG-tier files need a provisioned :5433 test DB), 1 pre-existing contract
drift (from upstream 8ab9f19).

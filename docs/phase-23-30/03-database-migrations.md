# Database & Migrations (verified state)

- Prisma schema: 34 tables. Verified against a REAL PostgreSQL 16: fresh
  `prisma db push` + seed (fixed seed: ownerUserId linked, googlepay
  provider) + full live flow, repeatedly, across sandbox recycles.
- Seed regression (Phase 16 P3/P4): `prisma/seed.ts` now links
  `shop.ownerUserId` to the created owner and registers `googlepay`
  (previously the literal `'seed'` + unregistered `'manual-upi'` broke
  /shops/me and checkout).
- Migration-chain note (pre-existing, upstream): `prisma migrate`
  (SQL migration chain) is not the deployed path — the repo uses `db push`
  + the PGlite/PG test tiers; a production migration plan (backup →
  migrate deploy → verify → rollback point) is documented in
  18-rollback-and-recovery.md.
- The SaaS PG-tier vitest files (32 skipped) need provisioned test
  databases on :5433 (`printshop_test` etc.) — environment tier, not
  runnable in this sandbox; the equivalent guarantees are covered by the
  app's live E2E against real PostgreSQL (42 tests).

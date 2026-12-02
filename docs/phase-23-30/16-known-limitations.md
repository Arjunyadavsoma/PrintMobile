# Known Limitations

1. Deployed instance (main) lacks the phase-16 fixes → journey breaks
   (15-e2e-acceptance). Owner: merge + redeploy.
2. CRON_SECRET not configured → scheduled cleanup/reconcile workflows fail.
3. Physical printing + Windows runtime unverified (no hardware).
4. Push notifications absent (polling only, labeled honestly).
5. Android production signing blocked on the owner keystore.
6. Pre-existing upstream: companion-contract artifact drift (fails on base
   commit too); SaaS main carries an accidental junk commit (8a6f0a1,
   noted not rewritten); PG-tier vitest files need provisioned :5433 DBs.
7. Live E2E suite's seed-dependent tests can't run against the deployed DB
   (no seeding access) — the deployed-journey probe covers it instead.
8. Single Vercel app serves as both staging and production — no dedicated
   staging split (owner hosting decision).

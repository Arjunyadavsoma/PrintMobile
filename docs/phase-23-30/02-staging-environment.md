# Staging Environment (honest status)

A deployed Vercel environment EXISTS and is healthy (health 200, real DB
rows, chunked uploads work end-to-end against it — verified by the
deployed-journey probe). Gaps blocking "true staging" classification:

1. It deploys from `main`, which does NOT include the phase-16 lifecycle
   fixes — the probe proved the deployed build cannot complete the journey
   (see 15-e2e-acceptance for the matrix). **Owner action: merge
   `phase-16/saas-reliability` → redeploy.**
2. No separate staging-from-production split: the single Vercel app + DB
   serves both; a dedicated staging project + DB is an owner hosting
   decision.
3. CRON_SECRET unconfigured (scheduled jobs failing).
4. Payment sandbox: the manual-UPI + UTR model needs no gateway; an
   external sandbox (PhonePe/Razorpay) remains owner-side.

Everything testable without owner access was tested against the deployed
instance from this sandbox (see 15-e2e-acceptance).

# Deployment Architecture (verified)

- **Hosting:** Vercel project "printshop-saas-three" →
  `https://printshop-saas-three.vercel.app`, deploying from the SaaS repo's
  `main` (Next.js API + web). Deployment includes a live PostgreSQL
  (shop rows verified via the public API).
- **Local bring-up (verified):** Node 22, `npm install`, `DATABASE_URL` →
  local PostgreSQL 16, `STORAGE_PROVIDER=memory`, generated secrets
  (JWT_*, DEVICE_TOKEN_PEPPER, PAYMENT_ENCRYPTION_KEY, REALTIME_EMIT_SECRET,
  SETUP_KEY, CRON_SECRET), `prisma db push` + `npx -y tsx prisma/seed.ts`,
  `next dev -p 3000`.
- **Scheduler:** GitHub Actions `cleanup-cron.yml` (every 5/10 min) calling
  `/api/v1/cron/cleanup` + `/api/v1/cron/reconcile-payments` on the deployed
  URL with Bearer CRON_SECRET; Vercel Hobby's daily cron is the safety net.
  Currently failing: CRON_SECRET not configured (see 00-baseline).
- **Storage:** local = memory provider; deployed = provider-backed (chunk
  uploads verified working through the deployed instance).
- **Realtime:** socket.io (web dashboards); Android polls (15 s) — never
  labeled push.

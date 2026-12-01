# SaaS Deployment (as verified locally)

Verified configuration: Node 22 + `npm install`, `DATABASE_URL` → PostgreSQL
16, `STORAGE_PROVIDER=memory` (dev; production uses Supabase storage via
SUPABASE_* secrets), generated `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET`/
`DEVICE_TOKEN_PEPPER`/`PAYMENT_ENCRYPTION_KEY`/`REALTIME_EMIT_SECRET`/
`SETUP_KEY`/`CRON_SECRET`, `next dev` (or the standalone production build via
`npm run build` + `start`). Schema: `prisma db push` (dev) / `prisma migrate
deploy` (production); seed: `npx -y tsx prisma/seed.ts` (2 shops with owners/
operators/printers/pricing — fixed in `phase-16/saas-reliability` to link
ownerUserId and register a valid payment provider). Production hosting
(Vercel) deployment and Supabase credentials remain owner-side.

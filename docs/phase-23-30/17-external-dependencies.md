# External Dependencies (exact owner actions)

| Dependency | Blocked work | Exact action |
|---|---|---|
| Merge + redeploy | End-to-end deployed journey | Merge printshop-saas `phase-16/saas-reliability` (2134dde) into main; Vercel auto-deploys; re-run the probe (LIVE_SAAS_BASE_URL=… node --test build-test/tests/live/deployed-journey.live.test.js) |
| GitHub PR-write scope | Opening PRs | Open compare links from the pushed branches (or widen the token scope) |
| Android keystore | Signed release APK/AAB | Set KEYSTORE_BASE64/KEYSTORE_PASSWORD/KEY_ALIAS/KEY_PASSWORD in repo secrets → tag v* |
| CRON_SECRET | Scheduled background jobs | Same secret in GitHub Actions secrets + Vercel env |
| Windows + printer | Physical print validation | Run the matrix in 10-physical-printer-validation.md |
| FCM project | Push notifications | Firebase project + server key → device registration endpoint |
| Dedicated staging project | Staging/production split | Vercel project + DB + env vars |

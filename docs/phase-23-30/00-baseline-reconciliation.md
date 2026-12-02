# Phase 23.0 — Baseline Reconciliation (re-verified, not assumed)

| Repo | Reported | Verified remote | Notes |
|---|---|---|---|
| printshop-saas | `5dbbb5f` phase-16/saas-reliability | ✅ tip = `5dbbb5f` → now `2134dde` (transition-matrix test added this phase) | all 5 Phase-16 fixes present in source; main advanced to `94e9192` (device-linking `8ab9f19` + accidental junk commit `8a6f0a1` adding `upload/Pasted Content_*.txt` — noted, never rewritten) |
| PrintMobile | `1802999` phase-15/production-validation | ✅ ancestor of tip → now `ed5f3b2` | 157→158 tests |
| PrintEXE | `4503e1c` main | ✅ unchanged | windows-build ✅ run 46758559951, msi-validation ✅ run 46758559913 |

Test re-runs (fresh clones, this sandbox): PrintMobile **158 unit/contract/security
(116 pass) + 42 live (42 pass)** against a fresh-seeded local SaaS @ 2134dde
(41 pre-existing + the new deployed-journey probe) — tsc ×2 + eslint clean.
SaaS vitest (Phase 15 turn): 1301 pass / 32 skipped (PG-tier needs a
provisioned :5433 DB) / 1 pre-existing failure — `companion.contract`
"is in sync" fails on base commit 8ab9f19 too (upstream device-linking
schema drift), verified by stash-and-rerun.

**Deployed instance discovered:** `https://printshop-saas-three.vercel.app`
(Vercel) — `/api/v1/health` 200 OK, `/api/v1/shops` returns real DB rows.
The GitHub "Scheduled Background Jobs" workflow (cleanup-cron.yml) FAILS
because it calls the deployed cron endpoints with `secrets.CRON_SECRET`
that is not configured in the repo (and/or Vercel env) — the endpoint
itself correctly answers 401 fail-closed (probed directly). Owner action:
set CRON_SECRET in GitHub Actions secrets + Vercel env vars.

CI runs: android-ci on main `37260a7` ✅ (run 46679383823); emulator ✅ run
46676337166 (tag emulator-0.14.4); the phase-15 branch carries no CI
(android-ci triggers on main/PRs — open the PR to run it; token lacks
PR-write scope, so both branches are pushed with one-click compare links).

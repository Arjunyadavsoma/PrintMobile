# Android Setup (development)

1. `npm install` (Node 22).
2. `npm test` — 116 unit/contract/security tests; `npm run test:live` adds
   the 41 live E2E tests when `LIVE_SAAS_BASE_URL` points at a SaaS instance
   (bring-up: docs/phase-15/05-customer-e2e.md).
3. Metro: `npm start`; install: `npm run android` (debug build; the emulator
   presets in the server dialog reach a host dev server via 10.0.2.2).
4. CI (GitHub Actions): `android-ci` (typecheck+lint+tests on main/PRs),
   `android-release` (signed release path), `android-emulator-tests`
   (real API-34 emulator boot smoke).
5. Local native builds need ~>10 GB disk for the RN toolchain — use CI.

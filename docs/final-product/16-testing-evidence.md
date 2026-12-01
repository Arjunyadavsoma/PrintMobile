# Testing Evidence (final)

Four evidence categories, honestly labeled:
- **Unit/contract (116, all green)**: app logic + every SaaS call's real
  route/method/headers/envelope; env enforcement; manifest security.
- **Live integration/E2E (41, all green)**: the app's REAL production stack
  against a real SaaS + PostgreSQL 16 instance (seeded; the Phase 16 fix
  branch — NO workaround data patches): auth reliability, customer flow,
  payment, merchant isolation, device protocol. Run:
  `LIVE_SAAS_BASE_URL=… npm run test:live` (serial; skips without the env).
- **Emulator (2/2 green)**: API-34 boot smoke on KVM runners (Phase 14 runs;
  re-runnable via `emulator-*` tags).
- **SaaS's own suite**: 1301 passing / 32 skipped (PG-tier env) / 1
  pre-existing upstream contract drift.
- **Physical**: NOT EXECUTED (no devices, no printer) — plan + matrix in
  docs/phase-15/03-device-testing.md.

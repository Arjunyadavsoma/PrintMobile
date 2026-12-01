# Database Compatibility

**The Android application does not touch any database directly.**

- The Printelyx SaaS remains the sole owner of schema, migrations, and
  business rules. The brief forbids a second database (§1.1) — and the
  app implements exactly that: every read and write crosses the
  documented REST contracts in `API_INTEGRATION_MATRIX.md`.
- No schema changes are proposed by this repository. The 28 Prisma
  models referenced by the brief live with the SaaS; this app expects
  their effects through API responses only.
- On-device persistence is limited to:
  - the session access token (AsyncStorage, app-private sandbox),
  - the configured API server address,
  - the onboarding-completed flag.
- Therefore there are **zero database-compatibility risks** introduced
  by the Android client. When the SaaS repository is connected (TD-001),
  any response-shape mismatch is corrected in the single API adapter
  layer (`src/services/api/`).

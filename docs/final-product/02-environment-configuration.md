# Environment Configuration

- No compiled-in API URL: the endpoint is user-configured at runtime; an
  unconfigured client fails loudly (`not_configured`).
- **Production mode** (release builds, fail-safe default): HTTPS only, no
  loopback/private-LAN hosts, and **only allowlisted production hosts**
  (`PRODUCTION_API_HOST_ALLOWLIST` in `src/config/env.ts` — reject reason
  `host-not-allowed`, incl. staging look-alikes and evil suffixes).
- **Development mode** (debug builds, `__DEV__`): accepts the documented
  emulator/device presets.
- A persisted URL a release build rejects is cleared and the app stays
  unconfigured (fail-safe).
- Manifest: `usesCleartextTraffic=false` in release (debug variant allows it
  for metro); enforced by `tests/config/env.test.ts` +
  `tests/security/manifest.test.ts`.
- SaaS env: see `docs/phase-15/05-customer-e2e.md` (local bring-up) — secrets
  generated per environment, never committed.

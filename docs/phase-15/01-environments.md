# Phase 15.1 — Environments and Configuration

## Configuration inventory (verified by source inspection)

| Concern | Mechanism | Source |
|---|---|---|
| API base URL | Runtime override, **no compiled-in default**; unconfigured client fails loudly (`not_configured`) | `src/config/env.ts` |
| Persistence | AsyncStorage `printelyx.settings.apiBaseUrl`, restored at boot | `src/services/storage/settings.ts`, `src/services/boot.ts` |
| In-app change | Server settings dialog (validate → apply → persist) | `src/screens/auth/ServerSettingsDialog.tsx` |
| Transport security | Manifest: `usesCleartextTraffic="false"` (main) / `true` (debug variant only) | `android/app/src/main/AndroidManifest.xml`, `android/app/src/debug/AndroidManifest.xml` |
| Deep links | `printelyx://` scheme (config constant) | `src/config/env.ts` `deepLinkScheme` |
| Notifications | No push infrastructure exists in the app (no FCM token registration code, no notification permission request) — see 08-notifications.md | audit, Phase 15.8 |
| Timeouts / retries | 15 000 ms request timeout; 500 ms GET retry backoff | `src/config/env.ts` |

## Environment matrix

| Environment | API base URL | Cleartext allowed | How selected |
|---|---|---|---|
| Development (emulator) | `http://10.0.2.2:3000` preset | yes — debug manifest + development mode | typed in the server dialog of a **debug** build |
| Development (physical device) | `http://192.168.1.<host>:3000` preset | yes — same as above | same |
| Staging | any `https://` public URL the owner deploys | no | server dialog; **no staging deployment exists yet** (owner action, see below) |
| Production | `https://printelyx.cc.cd` (documented preset) | no | server dialog; enforced rules below |

## Enforcement added in Phase 15.1 (previously only documented, not enforced)

`src/config/env.ts` now has an explicit build channel, defaulting to the
**fail-safe `production`**:

1. `setEnvironmentMode(__DEV__ ? 'development' : 'production')` is called first
   in `bootstrapApp()` — before any persisted setting is restored.
2. In production mode `setRuntimeApiBaseUrl()` rejects, with an exact reason
   (`productionUrlRejectionReason`):
   - any non-HTTPS URL (`not-https`),
   - loopback/private/LAN hosts — `localhost`, `127.0.0.0/8`, `10.0.0.0/8`,
     `192.168.0.0/16`, `172.16.0.0/12`, `169.254.0.0/16`, `::1`
     (`private-host`).
3. A persisted URL that a release build rejects (e.g. a dev URL restored into
   a release build after upgrade) **fails safe**: it is cleared from storage,
   the app stays unconfigured and shows the server dialog — it never silently
   talks to a non-production host over cleartext.
4. The server dialog shows the exact reason ("Release builds require HTTPS
   server addresses." / "…cannot use localhost or LAN addresses.").

## Why no compiled-in production default

The production endpoint is a documented preset (`ENVIRONMENT_PRESETS.production`),
not a silent default: there is no verified deployed Printelyx production server
today, and a wrong compiled-in default would send every release customer's
traffic to a dead or wrong host. ADR-001/TD-002 (Phase 13) chose explicit
configuration; Phase 15.1 adds the enforcement teeth. When the owner deploys
the production SaaS, pointing a release build at it is one dialog entry, and
the enforcement guarantees it is HTTPS on a public host.

## API endpoint inventory (all 22 routes the app can call)

auth: `POST /api/v1/auth/login|logout|register|forgot-password|reset-password`,
`POST /api/v1/auth/refresh`, `POST /api/v1/auth/register/check-slug`;
session: `GET /api/v1/me`, `POST /api/v1/me/password`;
guest order access: `X-Order-Token` header (no route);
shops: `GET /api/v1/shops`, `GET /api/v1/shops/me`, `GET /api/v1/shops/me/analytics`,
`GET /api/v1/shops/me/devices|jobs|orders|payment-events`;
admin: `GET /api/v1/admin/analytics|audit|orders|shops`;
device: `POST /api/v1/companion/pairing/begin`.
Upload, quote, checkout and tracking are shop-scoped subpaths of the routes
above (full matrix with payloads: `docs/phase-14/01-api-contract-matrix.md`).

## Automated guard

`tests/config/env.test.ts` (109-test suite, all passing): production mode
rejects cleartext and every private-host form (incl. `10.0.2.2`, `192.168.x`,
`172.16.x`, `169.254.x`, `::1`), does not clobber accepted values, accepts the
dev presets only in development mode, and the production preset itself passes
production safety. Defaults are asserted to be fail-safe (mode starts
`production`).

## Owner actions (blockers this phase cannot resolve)

- Deploy a staging SaaS environment (any HTTPS public URL) — required for the
  staging column of live E2E in 15.5–15.7.
- Confirm the production domain when the SaaS goes live; update
  `ENVIRONMENT_PRESETS.production` if it differs.

## Phase 15.1 delta (master-prompt extension): production host allowlist

Release builds now accept ONLY explicitly approved production hosts
(`PRODUCTION_API_HOST_ALLOWLIST` in `src/config/env.ts` — the single place
hostnames are approved). A public HTTPS host that is not on the list —
including staging look-alikes (`staging.printelyx.cc.cd`) and evil suffixes
(`printelyx.cc.cd.evil.com`) — is rejected with the exact reason
`host-not-allowed` ("This server address is not an approved Printelyx
production host."). When the production domain changes, update the allowlist
constant and its test. The full rejection matrix (cleartext, localhost,
127.0.0.1, 10.0.2.2, 192.168.x, 172.16.x, 169.254.x, ::1, unapproved hosts,
staging hosts, malformed, empty) is enforced by `tests/config/env.test.ts`;
development variants keep accepting the documented dev presets.

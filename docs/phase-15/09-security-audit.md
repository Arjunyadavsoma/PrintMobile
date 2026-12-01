# Phase 15.9 — Android Security Audit

## Findings (all Critical/High from THIS audit are fixed)

| # | Severity | Finding | Status |
|---|---|---|---|
| S-1 | **Critical** | Guest tracking used a flat payload while the real route nests it — the app could never track orders against production | **Fixed** (adapter) — found by the live tier, see 05 |
| S-2 | **Critical** | Quote requests omitted the required `addonIds` — pricing requests failed against the real backend | **Fixed** (boundary default) |
| S-3 | **High** | Upload-complete status compared case-sensitively — a FAILED upload could be treated as success | **Fixed** (normalized) |
| S-4 | **High** | Release APK carried dependency-merged legacy permissions (WRITE/READ_EXTERNAL_STORAGE, SYSTEM_ALERT_WINDOW) the app never uses | **Fixed** — release-variant overlay strips them (`android/app/src/release/AndroidManifest.xml`); enforced by `tests/security/manifest.test.ts` |
| S-5 | High | Merchant payment screen called the counter-path `verify-payment` for UTR orders (500 on `payment_submitted`) | **Fixed** (confirm-payment) |
| S-6 | Medium | Refresh/order tokens stored in AsyncStorage (plaintext on-device) | Open (documented): move to encrypted storage (e.g. react-native-encrypted-storage) — a native-dependency change that needs its own build+emulator cycle; on-device encryption is also enforced by Android full-disk encryption |
| S-7 | Medium | Release builds previously accepted any http:// server URL | **Fixed** (Phase 15.1 — HTTPS + public-host enforcement in production mode, fail-safe boot) |
| S-8 | Low | Payment screens are not FLAG_SECURE (screenshots possible) | Open (documented) — needs a small native module or library |
| S-9 | Low | allowBackup=false but no explicit dataExtractionRules | Acceptable — allowBackup=false disables backup + device transfer on all API levels |
| S-10 | Info | Cleartext traffic | Blocked in release (manifest) + double-enforced in JS (production mode rejects http:// URLs) |

## Verified secure behaviors

- **No secrets in APK/AAB**: no credentials compiled in; the API endpoint has
  NO default (must be user-configured; release builds enforce HTTPS + public
  host — `tests/config/env.test.ts`).
- **No sensitive tokens in logs**: the logger redacts sensitive keys
  (`redactMeta`, unit-tested); log level is warn in release builds.
- **Exported surface**: exactly one exported activity (launcher + deep
  links) — regression-tested.
- **No unsafe HTTP** (S-10), **no unauthorized file access** (S-4 fix),
  **no cross-user order access** (live-verified: wrong/foreign tokens 404;
  guest tokens never unlock merchant APIs — unit + live verified),
  **no cross-shop merchant access** (live-verified 404/403).
- **Server-authoritative payments** (live-verified: a client UTR alone never
  marks an order paid).
- **No-duplicate-print** safety (live-verified at both claim mechanisms +
  uncertain outcomes require operator reconciliation).
- Dependency audit: `npm audit --audit-level=high` runs in CI (non-blocking
  report; no high findings at the Phase 14/15 audits).

## Remaining items for the SaaS (reported, not changed here)

See 07: the transition-map 500s, the pageCountSource lifecycle chain, and
the two seed defects. These are SaaS-repo issues; the app cannot fix them.

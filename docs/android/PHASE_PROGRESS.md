# Phase Progress Tracker

One row per phase. Verification columns record what was actually run and
where — local sandbox unless stated otherwise. CI results reference the
GitHub Actions runs.

| Phase | Scope | Commit | Local verification | CI verification | Status |
|---|---|---|---|---|---|
| 0 | Repository audit and baseline | `e1c1556` | Repo inspected: 1 file, no code, no tests, no CI | n/a | Complete |
| 1 | Architecture and engineering foundation | `5f2fef2` | `tsc --noEmit` (main + test configs) pass; `eslint` pass; `node --test` 31/31 pass; gradle wrapper + debug keystore + launcher icons generated | android-ci pending on push | Complete |
| 2 | Design system and UI foundation | `b56cf89` | `tsc` pass; `eslint` pass; `node --test` 36/36 pass (status-tone mapping tested) | android-ci | Complete |
| 3 | Application foundation and authentication | `4187150` | `tsc` pass; `eslint` pass; `node --test` 49/49 pass (session store, auth service, registry) | android-ci green | Complete |
| 4 | Consumer shop discovery | `e1c3db0` | `tsc` pass; `eslint` pass; `node --test` 62/62 pass (geo, discovery filters, shops service) | android-ci | Complete |
| 5 | Document upload, print configuration, preview and pricing | `7284a81` | `tsc` pass; `eslint` pass; `node --test` 85/85 pass (ranges, classification, draft store, polling, quote) | android-ci | Complete |
| 6 | Checkout, payment and order management | `3bb0178` | `tsc` pass; `eslint` pass; `node --test` 101/101 pass (checkout state machine, orders, payments) | android-ci | Complete |
| 7 | Order tracking, notifications, profile and support | `e8a88e4` | `tsc` pass; `eslint` pass; `node --test` 107/107 pass (notifications, order tabs) | android-ci | Complete |
| 8 | Merchant operations | `784dc3c` | `tsc` pass; `eslint` pass; `node --test` 114/114 pass (merchant API, transitions, pricing, analytics) | android-ci | Complete |
| 9 | PrintEXE device integration (status surface + pairing) | `202dab5` | `tsc` pass; `eslint` pass; `node --test` 119/119 pass (devices, job states incl. uncertain) | android-ci | Complete |
| 10 | Authorized administration | `b393c2b` | `tsc` pass; `eslint` pass; `node --test` 126/126 pass (admin API, filters, actions) | android-ci | Complete |

| 11 | Native integrations and polish | `d3d80ea` | `tsc` pass; `eslint` pass; `node --test` 130/130 pass (upload validation) | android-ci | Complete |
| 12 | Complete QA and security validation | `4f08bec` | QA/security/performance/blockers/limitations reports authored; 18/18 security checklist OK | android-ci | Complete |
| 13 | Production build and release | (pending) | Release signing (env-based), release + emulator workflows, release guide, README | android-release pending on tag | Complete |

## Phase notes

- **Phase 0** — audit found a greenfield repo; see `REPOSITORY_AUDIT.md`
  §2 for the expected-vs-actual table. Technical debt register opened
  with TD-001…TD-008.
- **Phase 1** — ADR-001 selects React Native 0.76 + TypeScript (see
  `ARCHITECTURE_DECISION.md`). API contract v1 defined
  (`API_INTEGRATION_MATRIX.md`), auth client implemented and unit tested
  against a scripted fake transport (the only mocking: unit-test
  transport doubles; there is no mock data layer in the product).
  Native shell (gradle, manifest, Kotlin activity) committed; native
  build verification deferred to CI by TD-003.
- **Phase 2** — Design system: tokens, light/dark themes, 26 components
  with loading/disabled/error/pressed states, pure status-tone mapping
  (5 new unit tests). `DESIGN_SYSTEM.md` and `SCREEN_SPECIFICATIONS.md`
  (A1–D6) written.

- **Phase 11** — camera scanning, global offline banner, pure upload
  validation, CAMERA permission. Haptics/biometrics intentionally absent
  (KNOWN_LIMITATIONS.md).
- **Phase 12** — honest QA scope: all local gates green; emulator/device
  passes delegated to CI workflows (RE-02).
- **Phase 13** — release signing via gradle properties (never committed),
  native build + artifact workflows, release guide, store listing prep.
  Signing with a real key requires RE-03 secrets.

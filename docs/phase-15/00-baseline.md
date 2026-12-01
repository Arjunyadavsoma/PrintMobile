# Phase 15.0 — Repository and Release Baseline

Recorded 2026-12-01 (Phase 15 opening), all evidence queried from the live
GitHub API before any Phase 15 work.

## Repository state (remote `main` of each repository)

| Repository | Branch | SHA (tip) | Relationship to Phase 14 baseline |
|---|---|---|---|
| Arjunyadavsoma/PrintMobile | main | `37260a7` | **Is** the Phase 14 baseline — no commits since; ancestry trivially holds |
| Arjunyadavsoma/printshop-saas | main | `ee13199` | Same as the Phase 14 drift check (verified backward-compatible then) |
| Arjunyadavsoma/PrintEXE | main | `9b514f2` | Same as the Phase 14 drift check (test infra + diagnostics only) |

Phase 15 work branch: `phase-15/production-validation`, created from `37260a7`.

## PrintMobile tags and workflow state at baseline

| Tag | Points at | Meaning |
|---|---|---|
| `v0.14.2` | `44622d2` | Authoritative release build (run 46669336213, completed success) |
| `v0.14.1` | `ca869fd` | Failed release (missing RN CLI at release bundling) |
| `v0.14.0` | `9c47fd2` | First release attempt (JDK path failure) |
| `emulator-0.14.4` | `1a56e6e` | Successful emulator instrumentation run (2/2 tests) |

Latest runs at baseline: `android-ci` on `main` — completed success;
`android-emulator-tests` on `emulator-0.14.4` — completed success.

## Artifact availability (from Phase 14, still current)

Verified via aapt/apksigner/sha256sum on downloaded copies (workspace
`download/` + GitHub artifacts from run 46669336213):

| Artifact | Size (B) | SHA-256 | Signing |
|---|---|---|---|
| `Printelyx-debug-v0.14.2.apk` | 132,813,143 | `9f653148df976f707b13033ed18e414504ff7805e7b25361457a7ae12d841f0e` | debug key |
| `Printelyx-app-release.apk` | 54,659,636 | `247425a27f5d9e89e81e724d7eb59169a8062b867fd7ebaf8d87cc5400c116c7` | **debug key (RE-03 open)** |
| `Printelyx-app-release.aab` | 37,203,691 | `a42d13c3ef0029ffd6340fc907f96af7999aaa115148b0229c99be5f0ebc9d04` | **debug key (RE-03 open)** |

All are `com.printelyx.mobile` versionName 0.1.0, versionCode 1, minSdk 24,
targetSdk 34, compileSdk 35. Emulator instrumentation evidence: run 46676337166
(`Starting 2 tests on emulator-5554 - 14` → `0 failed` → `BUILD SUCCESSFUL in 11m 11s`).

## Phase 14 documentation inventory (docs/phase-14/)

00-repository-audit … 17-final-verification: 18 documents, including the
API contract matrix (01), auth integration (02), environment record
(02-environment-and-client), upload pipeline (04), pricing contract (05),
payment integration (06), drift verifications, security audit (13),
build-and-release (14), known limitations (15), production readiness (16).

## Environment facts that bound Phase 15 execution

- This sandbox has **no physical Android device, no real printer, no
  Postgres/Docker for a live SaaS deployment, no payment-provider account,
  and no production keystore**. Local full native builds exceed the 9.9 GB
  disk ceiling (three measurements, docs/phase-14/14) — GitHub Actions is the
  authoritative Android builder.
- The GitHub token available here can push branches/tags and create PRs, but
  cannot `workflow_dispatch` (HTTP 403) — emulator runs are triggered by the
  `emulator-*` tag path added in Phase 14.

## Test suite at baseline

15 test files, 103 tests, all passing (local + `android-ci` on every
phase-14-final commit). Architecture: `tests/support/apiHarness.ts` — a
scripted fake transport behind the REAL `ApiClient`, asserting the app's
HTTP contract (request URLs/headers/bodies and SaaS envelope handling);
plus store and unit tests for pricing math, page ranges, and session state.

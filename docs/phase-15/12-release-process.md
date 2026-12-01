# Phase 15.12 — Release Workflow (hardened this phase)

## android-release.yml (the production path)

1. **Verify ladder** on every run: typecheck, lint, unit tests (CI-tested on
   the exact final commit).
2. **Production signing gate** (tag `v*` builds): hard-fails BEFORE building
   if any of `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`,
   `KEY_PASSWORD` is missing — a production release is never silently
   debug-signed. Secret formats + keytool/backup/rotation: 02-signing.md.
3. **Fail-safe Gradle signing**: release artifacts sign with the release
   keystore or come out UNSIGNED; debug-signing a release requires the
   explicit internal-testing opt-in property.
4. **Debug APK uploads always** (internal testing artifact, clearly named).
5. **Post-build verification**: aapt badging (package/version),
   apksigner verify (APK — refuses a debug-signed production tag),
   jarsigner -verify -strict (AAB).
6. **Checksums + metadata**: SHA-256 for every artifact + commit/ref/
   timestamp/signing-mode written into `checksums.txt` and
   `build-metadata.txt` and uploaded with the artifacts.
7. Internal-testing (workflow_dispatch) builds are explicitly labeled
   `signing=debug-key (INTERNAL TESTING ONLY)` in the build metadata.

## android-ci.yml (main + PRs)

Node 22 + Temurin 21: typecheck, lint, unit tests, dependency audit report.

## android-emulator-tests.yml (`emulator-*` tags + weekly)

Real API-34 emulator on a KVM runner: metro on the host + `adb reverse`, the
two boot-smoke instrumentation tests (Phase 14: 2/2, BUILD SUCCESSFUL).

## Owner actions still open

- Provide the four signing secrets (RE-03) — the next `v*` tag then produces
  the first production-signed release.
- Deploy a staging/production SaaS + real payment gateway sandbox (RE-01/05)
  for live-environment release validation.

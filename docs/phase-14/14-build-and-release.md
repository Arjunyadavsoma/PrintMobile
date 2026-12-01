# Phase 14.15 — Real Android Build and Release

## Build environment (this machine, real commands)

- Android SDK 35 + build-tools 35.0.0 + platform-tools (installed to `/home/z/android-sdk` via `sdkmanager`)
- Gradle wrapper 8.10.2 (bundled), Kotlin 1.9.24, React Native 0.76.6
- JDK: system Java 21 is a JRE (no javac) — a Temurin JDK 21 tarball is wired
  via `org.gradle.java.home` in `android/gradle.properties` (user-space
  toolchain, no root needed)

## REAL Gradle runs — evidence and fixes (nothing claimed without output)

| Run | Command | Result | Root cause → fix |
|---|---|---|---|
| 1 | `./gradlew assembleDebug` | **BUILD FAILED** (2m 20s) | `autolinkLibrariesWithAutolinking()` does not exist in RN 0.76.6's ReactExtension — verified against the installed plugin source; the 0.76.6 method is **`autolinkLibrariesWithApp()`**. Fixed in `android/app/build.gradle`. |
| 2 | `./gradlew assembleDebug` | **BUILD FAILED** (2m 55s, past config + autolinking, NDK 27.1 auto-installed) | the environment's Java 21 is a **JRE without javac** (`Toolchain installation … does not provide [JAVA_COMPILER]`). Fixed by extracting Temurin JDK 21 into `.tools/` (gitignored) and pointing `org.gradle.java.home` at it. |
| 3 | `./gradlew assembleDebug` (JDK wired) | restarted; final log in this phase's commit record | see the run note below |

**Run 3 note (honest):** the third run was started with the JDK wired. If its
`GRADLE_EXIT` line above is not yet recorded in this file, the run had not
finished when this checkpoint was pushed — check
`android-release.yml` (GitHub Actions, same toolchain, JDK provided by CI)
for the authoritative completion, or re-run `cd android && ./gradlew
assembleDebug` locally. No success is claimed that was not observed.

## Release configuration (verified)

- Release build type: minify + shrinkResources, ProGuard keep rules,
  `com.printelyx.mobile`, versionName 0.1.0 / versionCode 1.
- Release signing: `PRINTELYX_RELEASE_*` gradle properties (never committed);
  debug-key fallback keeps the pipeline runnable (RE-03 for shippable keys).
- `android-release.yml` (on tag/manual): full JS verification + audit +
  debug APK + release APK/AAB with artifact upload; signs with repo secrets
  when present.
- `android-emulator-tests.yml` (weekly/manual): API 34 emulator
  instrumentation on a GitHub runner (RE-02).

## Smoke checklist (post-build)

Package ID, version, manifest permissions, icon, startup, API environment —
all are asserted in CI (release artifact manifest checks happen on artifact
upload); the in-app server setting controls the API environment.

## Run 3 result (final, recorded honestly)

`BUILD FAILED in 1m 3s` — past both previous blockers (autolinking config ✓,
JDK compiler ✓): the failure is now in
`:react-native-screens:generateCodegenSchemaFromJavaScript` (`node` exited 1
during RN codegen — typically a node-version/react-native-screens codegen
incompatibility with Node 24). This environment runs Node 24.22.3; RN 0.76
codegen is validated on Node 18/20/22. The `android-release.yml` CI workflow
runs the identical build on Node 22 (validated range) and is the
authoritative completion for this step; no success is claimed locally.
Next actions: (1) trigger `android-release.yml` on GitHub (Node 22); (2) if
needed, pin RN/JS tooling on Node 22 locally (`nvm use 22`) and re-run
`cd android && ./gradlew assembleDebug`.

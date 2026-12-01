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


## Run 3 result — CORRECTED with verified root causes (final pass)

The earlier "Node 24 incompatibility" attribution was WRONG and is corrected
here with the actual evidence from the final pass (a run on Node 22.14.0 —
SHA-256-verified — failed identically, disproving the Node-version theory):

| # | Real failure (from gradle output) | Root cause | Fix |
|---|---|---|---|
| 3a | `:react-native-screens:generateCodegenSchemaFromJavaScript` — `Unknown prop type for "accessibilityContainerViewIsModal": "undefined"` | `react-native-screens` resolved to **4.30.1** under `^4.5.0` — far beyond the RN 0.76.6 release train; its props are unparseable by 0.76.6 codegen | **pinned `react-native-screens@4.4.0`** (exact, committed); codegen then passed |
| 3b | `Gradle build daemon disappeared unexpectedly` / `Unable to create parent directories … No space left on device` | **disk full** (9.9 GB root filesystem, 0 bytes free) from gradle transform caches + tool archives | cleaned gradle transforms (2.3 GB), npm cache, tool archives → 2.5 GB free; `gradle.properties` retuned for the 4 GB RAM box (`-Xmx1536m`, `workers.max=1`, `kotlin.daemon.jvmargs=-Xmx1024m`, committed) |

**Final build run:** executed via `scripts/build-android.sh` with Gradle
8.10.2, Kotlin 1.9.24, Temurin JDK 21.0.13.1, SDK 35 + build-tools 35.0.0,
Node 22.14.0. Exact exit codes and the APK SHA-256 are recorded in the
FINAL SUMMARY block (appended below by the script's actual output).

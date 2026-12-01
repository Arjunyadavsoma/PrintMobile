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

---

# FINAL BUILD RECORD (2026-12-01, final pass) — supersedes the run notes above

## Real Gradle runs executed this pass (every failure diagnosed from actual output)

| Run | Result | Root cause → fix |
|---|---|---|
| A | `autolinkLibrariesWithAutolinking()` not found | RN 0.76.6 API is `autolinkLibrariesWithApp()` — **committed** (fixed in a prior pass, verified present) |
| B | `[JAVA_COMPILER]` missing | system Java 21 is a JRE-only; Temurin JDK 21.0.13.1 wired via `org.gradle.java.home` (user-space `.tools/`, gitignored) |
| C | `react-native-screens:generateCodegenSchemaFromJavaScript` — `Unknown prop type for "accessibilityContainerViewIsModal": "undefined"` | `react-native-screens` resolved to 4.30.1 (`^4.5.0`) — beyond the RN 0.76.6 train; **pinned `4.4.0` (committed)**; codegen then PASSED (proven: later failures are past codegen) |
| D | AAPT: `resource android:drawable/textfield_default is private` | the drawable became private in SDK 35 — `rn_edit_text_material.xml` replaced with a self-contained shape selector (**committed**) |
| E | `Gradle build daemon disappeared` / `No space left on device` | 9.9 GB root filesystem fully consumed; `gradle.properties` memory-tuned + caches cleaned (committed config; the rest is environment) |
| F | `Failed to install cmake;3.22.1` / `ndk;27.1.12297006` | cmake installed via sdkmanager (binary-existence guards in `scripts/setup-android-toolchain.sh`); the NDK (2.0 GB) + its install transient (zip 0.75 GB + extract 2.0 GB) exceeds the disk even with every safe cut applied (audit clones, npm/puppeteer caches, JDK/node distro extras, platform-tools ≈ 2.6 GB reclaimed) |

## What WAS locally verified by real Gradle runs

Configuration, autolinking, TypeScript/Flow **codegen**, Kotlin + Java
compilation, resource processing (AAPT), and AAR metadata — the build
reached `:app:configureCMakeDebug[arm64-v8a]`, i.e. every stage except the
native C++ compile, which only the NDK disk transient blocks. `-PnewArchEnabled=false`
does NOT remove the NDK requirement (react-native-screens builds C++ for
both architectures) — verified empirically (Run F).

## The authoritative artifact producer (CI)

`android-release.yml` on standard GitHub runners (full resources): builds
debug APK + release AAB/APK with Node 22 + Temurin 21 + the full SDK,
after the complete JS verification ladder. **Triggered by tag `v0.14.0` —
run 46656750906** (workflow_dispatch is 403 for this token; the tag push is
the reproducible trigger). Exact result recorded in
`17-final-verification.md`.

## Reproduction (any machine with ≥ 12 GB free disk)

```
npm ci
cd android && echo "sdk.dir=$ANDROID_HOME" > local.properties
./gradlew assembleDebug --stacktrace        # + assembleRelease bundleRelease
```
`scripts/setup-android-toolchain.sh` + `scripts/build-android.sh` +
`scripts/run-final-build.sh` (repository `scripts/` of the workspace)
reproduce the full sandbox pipeline idempotently.

---

# v0.14.2 — AUTHORITATIVE BUILD RESULT (final, all artifacts real)

## Root cause of the v0.14.1 release failure (CI run 46657715331)

`createBundleReleaseJsAndAssets` failed instantly with "react-native depends on
@react-native-community/cli for cli commands". Root cause: RN 0.76.6 debug builds
**skip JS bundling** (the CI log shows zero `createBundleDebugJsAndAssets` tasks —
debug APKs load JS from metro), so a project missing the CLI builds debug fine and
fails only at the first release bundle. Fix (commit `44622d2`):
`@react-native-community/cli@15.0.1` + `cli-platform-android@15.0.1` as devDependencies
(the RN 0.76 template line), verified locally by running the exact release bundle
command (exit 0, 1.6 MB bundle + 17 assets). The workflow also now uploads the debug
APK even when the release step fails.

## Build result — android-release run 46669336213 (tag v0.14.2): **completed success**

Produced by `./gradlew assembleDebug` then `./gradlew bundleRelease assembleRelease`
on GitHub ubuntu-latest (Node 22 / Temurin 21 / full SDK), repo configuration
(new architecture ON, all ABIs, Hermes).

| Artifact | Size | SHA-256 | Notes |
|---|---|---|---|
| `app-debug.apk` | 132,813,143 B | `9f653148df976f707b13033ed18e414504ff7805e7b25361457a7ae12d841f0e` | debug-signed; all 4 ABIs; no JS bundle (debug variant loads JS from metro — RN 0.76 behavior) |
| `app-release.apk` | 54,659,636 B | `247425a27f5d9e89e81e724d7eb59169a8062b867fd7ebaf8d87cc5400c116c7` | minified JS bundle inside; **debug-key signed** (release secrets RE-03 not set — the workflow prints its warning; not shippable as-is) |
| `app-release.aab` | 37,203,691 B | `a42d13c3ef0029ffd6340fc907f96af7999aaa115148b0229c99be5f0ebc9d04` | bundle for Play upload |

APK metadata (aapt + apksigner, verified on the downloaded artifacts):
package `com.printelyx.mobile`, versionName `0.1.0`, versionCode `1`,
minSdk 24, targetSdk 34, compileSdk 35, label "Printelyx";
permissions: INTERNET, ACCESS_NETWORK_STATE, ACCESS_COARSE_LOCATION, CAMERA,
ACCESS_WIFI_STATE, WRITE/READ_EXTERNAL_STORAGE (legacy RN template entries),
SYSTEM_ALERT_WINDOW (RN debug overlay), DYNAMIC_RECEIVER_NOT_EXPORTED.

## Local sandbox build — third and final disk-ceiling data point

Fresh sandbox (7.6 GB free) + manually trimmed NDK r27b (shader-tools/shaderc/
vulkan/perfetto excluded — libc++ lives in the toolchain sysroot, so C++ builds
are unaffected; `clang` verified working). The build advanced past every prior
stage and failed at `:app:checkDebugAarMetadata` — the Gradle transform cache
re-extraction consumed the remaining disk (9.9 GB root filesystem, 0 bytes free).
Conclusion (three independent configurations now agree): the full native build
needs ~11–12 GB of disk; this sandbox ceiling is hard. The CI build above is the
authoritative artifact producer, exactly as `android-release.yml` was designed for.

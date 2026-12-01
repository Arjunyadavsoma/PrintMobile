# Phase 14 — Stage 17: Final Verification Record

Date: 2026-12-01 (final execution pass) · All evidence below was produced by
actual commands in this environment; nothing is inferred from prior reports.

## 1. Repository baseline (Stage 1)

| Repo | Local HEAD | Remote main | Divergence | Tree |
|---|---|---|---|---|
| `Arjunyadavsoma/PrintMobile` | `9175345` | `9175345` (= local) | none (0 behind / 0 ahead) | clean |
| `Arjunyadavsoma/printshop-saas` | `c0b240a` (fresh clone) | `c0b240a` | none | clean, read-only |
| `Arjunyadavsoma/PrintEXE` | `116faab` (fresh clone) | `116faab` | none | clean, read-only |

**Environment incident, recorded honestly:** the sandbox was recycled mid-phase —
the local PrintMobile checkout (including `.git`) was wiped back to an unrelated
platform scaffold (`21b53bf`); the two sibling clones were deleted. Recovery was
a **plain re-clone from the remote** (no force-push, no history rewrite — the
remote was and remained the authority; local `main` was reset only forward to the
already-pushed `9175345`, then re-cloned). All Phase 14 commits `c65fa89…9175345`
verified present after recovery (`git log afa1138..main` = 13 phase-14 commits
on top of the phase 1–13 series).

**CI:** `android-ci` for `9175345` = **completed success** (GitHub Actions,
queried via API). No uncommitted files on any of the three working trees.

## 2. Sibling drift since the Phase 14.0 audit (contract re-verification)

- **printshop-saas `cc43187 → c0b240a`** (6 commits): refresh-token rotation
  state moved from cache to the **database** (`56fdd95`), a device-auth test
  matrix, UI-enhancement phases, one incident report doc.
  `git diff --name-only cc43187..c0b240a -- src/app/api` shows **only
  `cron/cleanup`** changed — **zero API route files changed**; the
  `/api/v1/auth/refresh` route handler is byte-identical. The Android contract
  surface (paths, request/response shapes, envelope, X-Order-Token) is
  **unchanged**; the drift is server-internal persistence only (rotation
  semantics — single-use jti — preserved).
- **PrintEXE `9742f3d → 116faab`** (6 commits): Windows-side fixes only
  (raw-winspool export set, single-flight refresh in C#, diagnostics,
  spooler tests). No protocol, endpoint, or event changes. Android's
  device surface (REST polling, commands, pairing ticket, job statuses)
  remains contract-correct.

## 3. Toolchain (Stage 2) — actually installed and verified this pass

| Component | Version | Evidence |
|---|---|---|
| Android SDK | platforms;android-35, build-tools;35.0.0, platform-tools | `sdkmanager` install log; `ls .tools/android-sdk/platforms` = `android-35` |
| JDK | Eclipse Temurin **21.0.13.1** (full JDK) | `javac 21.0.13.1` executes; `org.gradle.java.home` pinned in `gradle.properties` |
| Gradle wrapper | **8.10.2** | `./gradlew --version` |
| Kotlin | **1.9.24** | `./gradlew --version` |
| Node (for RN codegen) | **v22.14.0** (official dist, **SHA-256 verified** against `SHASUMS256.txt`: `69b09dba5c8dcb05c4e4273a4340db1005abeafe3927efda2bc5b249e80437ec`) | checksum output in toolchain log |
| System Node (app gates) | v24.22.3 | `node --version` |

The environment itself: **4 GB RAM, 2 CPUs** — the default Gradle heap
(2 GB) plus the Kotlin daemon exceeded available RAM and the OS killed the
daemon mid-compile; `gradle.properties` was retuned for this box
(`-Xmx1536m`, `workers.max=1`, `kotlin.daemon.jvmargs=-Xmx1024m`) — a
committed, reproducible change.

## 4. Build-blocker history (all real failures with real fixes)

| # | Failure (from actual gradle output) | Root cause | Fix (committed) |
|---|---|---|---|
| 1 | `Could not find method autolinkLibrariesWithAutolinking()` | that method does not exist in RN 0.76.6's ReactExtension | `android/app/build.gradle` uses the **0.76.6 API `autolinkLibrariesWithApp()`** |
| 2 | `Toolchain installation … does not provide [JAVA_COMPILER]` | system Java 21 is a JRE (no javac) | Temurin JDK 21 via `org.gradle.java.home` (user-space, never committed) |
| 3 | `:react-native-screens:generateCodegenSchemaFromJavaScript` — `Unknown prop type for "accessibilityContainerViewIsModal": "undefined"` | **not** a Node-version issue: `react-native-screens` resolved to **4.30.1** (`^4.5.0`), far beyond the RN 0.76.6 release train; its props are unparseable by 0.76.6 codegen | **pinned `react-native-screens@4.4.0`** (the 0.76-compatible line) — verified the codegen then passes |
| 4 | `Gradle build daemon disappeared unexpectedly` | 4 GB RAM: daemon + Kotlin daemon + node workers → OOM kill | gradle.properties memory retune (above) |

## 5. Local live-backend feasibility (Stage 8 classification)

No docker/podman/psql binaries; no reachable Postgres. The SaaS requires a
real `DATABASE_URL` (Supabase/Postgres; PGlite is used only inside its own
test suites, not as a server runtime). **A live end-to-end run is therefore
not possible in this sandbox** — it requires a deployed/staging SaaS endpoint
(only external blocker; the Android app is fully wired for it via the
in-app Server setting).

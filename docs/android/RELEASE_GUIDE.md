# Release Guide

## 1. Build variants

| Variant | Command | Output |
|---|---|---|
| Debug APK | `cd android && ./gradlew assembleDebug` | `app/build/outputs/apk/debug/app-debug.apk` |
| Release APK | `cd android && ./gradlew assembleRelease` | `app/build/outputs/apk/release/app-release.apk` |
| Release AAB | `cd android && ./gradlew bundleRelease` | `app/build/outputs/bundle/release/app-release.aab` |

Signing: release uses `PRINTELYX_RELEASE_*` gradle properties when
present, otherwise falls back to the debug key (pipeline stays green;
such builds are NOT shippable). Never commit release keystores or
properties files.

## 2. CI pipelines

- `android-ci.yml` — typecheck + lint + 130 unit tests on every
  push/PR (green on all phase commits).
- `android-release.yml` — on `v*` tags or manual dispatch: full JS
  verification, dependency audit, debug APK, release APK + AAB, artifact
  upload. Signs when repository secrets exist.
- `android-emulator-tests.yml` — instrumented tests on an API 34
  emulator (weekly/manual; RE-02).

## 3. Release checklist

1. RE-01: connect/verify the Printelyx SaaS endpoint (run the app
   against a staging instance and walk the flows in
   `SCREEN_SPECIFICATIONS.md`).
2. RE-03: create the release keystore; add secrets `KEYSTORE_BASE64`,
   `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`.
3. RE-04: add FCM configuration for push delivery.
4. Run the device checklist: small/standard/large screens, keyboard,
   rotation, dark mode, slow network, interrupted upload, kill during
   checkout (order must appear pending, never lost).
5. Bump `versionCode`/`versionName` in `android/app/build.gradle`.
6. Tag `v0.1.0` → the release workflow produces the signed AAB.
7. Play Console: complete Data Safety (documents at rest are
   server-side; app stores only session token + server address), add the
   privacy policy URL, upload the AAB, roll out to internal testing.

## 4. Store listing (prepared)

- Name: Printelyx — Print & Pickup
- Short description: Discover print shops, upload documents, pay
  securely, and track your order to pickup.
- Full description and screenshots: pending real backend data (RE-01);
  never ship screenshots with fabricated data.

## 5. Manual release steps (not automatable here)

Play Store upload, FCM setup, and release-secret provisioning all
require owner action; each is listed in RELEASE_BLOCKERS.md.

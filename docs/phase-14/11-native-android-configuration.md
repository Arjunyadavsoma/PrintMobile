# Phase 14.12 — Native Android Configuration & Permissions Audit

## Toolchain compatibility (verified, 
- React Native 0.76.6, React 18.3.1 | Gradle wrapper 8.10.2 ( JDK 21 |
  AGP via the RN 0.76 gradle plugin ( Kotlin 1.9.24 | compileSdk 35,
  targetSdk 34, minSdk 24 | Hermes + new architecture enabled.
- Native modules (all mainstream, autolinked): screens, safe-area-context,
  async-storage, vector-icons, document-picker, image-picker, geolocation,
  netinfo, fs, js-sha256 (pure JS).
- Real Gradle build status: see `14-build-and-release.md` (built with
  Android SDK 35 + build-tools 35.0.0 on JDK 21 in this environment).

## Permissions (manifest audit — verified against actual features)

| Permission | Feature | Request behavior |
|---|---|---|
| INTERNET, ACCESS_NETWORK_STATE | API client + connectivity banner | runtime-free |
| ACCESS_COARSE_LOCATION | optional nearby-shop distance; discovery fully works without it (name sort, no radius) | requested on explicit user action; denial never blocks browsing |
| CAMERA | optional document scanning (image picker) | requested by the picker on use; denial falls back to file picking |

No storage, contacts, SMS, phone, or mic permissions. No broad media
permissions — the modern SAF document picker is used.

## Deep links

- `printelyx://…` — this app's scheme (manifest + linking config):
  sign-in, orders, shops. Deep links only navigate; they never mutate state
  or mark payments.
- `printshop://pair` — PrintEXE's Windows scheme; the Android app displays
  the pairing URL/ticket for use on the PC and never registers it.
- `upi://pay` — opened via Linking into the user's UPI app (returned results
  are never trusted as payment proof).

## Camera scanning

Verified: `launchCamera` (image picker) with permission-denial handling,
cancellation and validation; a captured image enters the SAME chunked
upload + server page-count pipeline as picked files — no separate
"scan" claim beyond a camera capture feeding the real pipeline.

## Biometrics

Not implemented (no backend flow; a local biometric check is not
authentication) — unchanged, documented in 15-known-limitations.md.

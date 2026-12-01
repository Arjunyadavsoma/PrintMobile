# Phase 15.3 — Physical Device Testing

## Status: **BLOCKED — no physical Android device is connected to this environment**

No Samsung Galaxy S23, SM-M136B, or any other physical device is attached to
this sandbox (no ADB device is ever present). Per the directive, physical
testing is **not claimed**; emulator and static results are labeled as such
below. This file doubles as the executable test plan for the moment a device
is available.

## Planned device matrix (the two available target devices)

| # | Device | Android | App build | Test group | Result | Evidence | Defect |
|---|---|---|---|---|---|---|---|
| 1 | Samsung Galaxy S23 | 16 | debug | Installation | ⬜ | | |
| 2 | Samsung Galaxy S23 | 16 | debug | Permissions | ⬜ | | |
| 3 | Samsung Galaxy S23 | 16 | debug | Network | ⬜ | | |
| 4 | Samsung Galaxy S23 | 16 | debug | Compatibility | ⬜ | | |
| 5 | Samsung SM-M136B | 14 | debug | Installation | ⬜ | | |
| 6 | Samsung SM-M136B | 14 | debug | Permissions | ⬜ | | |
| 7 | Samsung SM-M136B | 14 | debug | Network | ⬜ | | |
| 8 | Samsung SM-M136B | 14 | debug | Compatibility | ⬜ | | |
| 9 | Both | 14/16 | release (keystore-signed) | Installation (upgrade from debug) | ⬜ | | |

### Installation checks (per device)

Clean install (adb install -r after uninstall), upgrade install over the
previous version, cold launch, splash screen, app lifecycle (home → resume,
recents kill → relaunch), back navigation to exit, deep link
`printelyx://order/<id>` cold and warm, force-stop → restart with state
restored (server address, onboarding flag, guest order tokens).

### Permission checks

- ACCESS_COARSE_LOCATION — nearby shop discovery. Deny → discovery still
  works without location (documented behavior); revoke later; grant later.
- CAMERA — optional scan-to-upload path. Deny → upload via file picker still
  works; grant later.
- Android 13+ POST_NOTIFICATIONS — the app requests nothing (no push
  infrastructure yet, see 08-notifications.md); verify it never prompts.
- No microphone, storage, or contacts permissions are requested (verified in
  the manifest; note: dependency-merged legacy storage permissions are a
  Phase 15.9 audit finding, being stripped there).

### Network checks

Wi-Fi vs mobile data, slow network (throttled), airplane mode (offline banner
+ queued retry), network restoration, API timeout behavior (15 s), expired
authentication during a request (auto-refresh, then clear-and-relogin),
background → foreground transitions.

### Compatibility checks

Screen dimensions (S23 tall/narrow vs M136B HD+), keyboard open/close with
`adjustResize`, safe areas (status/navigation bars, display cutout), file
picker behavior on Android 14 vs 16, large documents (100+ page PDF rendering
and upload), dark mode (follows system).

## What IS verified today (label: emulator / static)

| Check | Class | Evidence |
|---|---|---|
| App installs and boots without crashing | **Emulator** (real API-34 x86_64 GitHub runner, metro on host) | Phase 14 run 46676337166: 2/2 instrumentation tests, `BUILD SUCCESSFUL in 11m 11s` |
| RN surface mounts, window content displays | **Emulator** | same run (`AppBootSmokeTest`) |
| minSdk 24 / targetSdk 34 / compileSdk 35 | **Static** (aapt on the real artifacts) | Phase 14 artifact verification |
| Manifest permission set | **Static** | `android/app/src/main/AndroidManifest.xml` review (this phase) |
| Deep-link scheme registered | **Static** | manifest `VIEW/DEFAULT/BROWSABLE printelyx://` + `src/navigation/linking.ts` |

## Required to unblock

One of the two devices connected over USB to any machine with this
repository checked out (or a GitHub Actions self-hosted runner with a
device): run the matrix above and fill in Result/Evidence/Defect columns.

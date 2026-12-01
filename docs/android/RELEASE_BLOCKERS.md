# Release Blockers

Items that block a Play Store production release. None blocks the
repository build; all are external dependencies.

| # | Blocker | Owner | Detail |
|---|---|---|---|
| RE-01 | Printelyx SaaS backend not connected | User | No real API to verify the 40+ contract endpoints against (TD-001). The app is fully wired but must be validated against the real SaaS before store release. |
| RE-02 | Android build verification on CI not yet green | CI | `android-release.yml`/`android-emulator-tests.yml` must run on GitHub runners (first native build of the RN 0.76 template + 7 native modules). Fix any native build issues surfaced there. |
| RE-03 | Release signing certificate | User | A release keystore must be generated and provided as repository secrets (`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`) — the current release build falls back to the debug key and is not shippable. |
| RE-04 | Push notification delivery (FCM) | User | Google services configuration (google-services.json / FCM credentials) must be added; the register-device call is implemented but there is no token source yet. |
| RE-05 | Payment gateway confirmation | User | The hosted-checkout contract must be confirmed against the real gateway used by the SaaS (TD-004) before accepting real payments. |

Non-blocking but recommended before release: Play Store listing assets,
privacy policy URL, and the device-test checklist in RELEASE_GUIDE.md.

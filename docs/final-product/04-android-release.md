# Android Release

Fail-safe signing (`docs/phase-15/02-signing.md`): the release APK/AAB sign
with the release keystore or ship UNSIGNED — never silently debug-signed.
Tagged production builds (`v*`) hard-fail before building if any of
`KEYSTORE_BASE64` / `KEYSTORE_PASSWORD` / `KEY_ALIAS` / `KEY_PASSWORD` is
missing. Post-build: aapt badging, apksigner verify (APK), jarsigner -strict
(AAB), SHA-256 checksums + build metadata artifacts. The owner's keystore is
still required (RE-03) — exact keytool/backup/rotation steps in 02-signing.

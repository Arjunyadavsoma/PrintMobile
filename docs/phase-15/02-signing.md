# Phase 15.2 — Production Android Signing

## Current status

**The owner's production keystore does not exist yet.** Per the Phase 15
directive, an arbitrary keystore was NOT generated and treated as the owner's
signing identity — generating it here would put a throwaway key into the
release chain and nobody could rotate it safely. Until the owner supplies one,
tagged production builds **fail by design** (see below), and only explicitly
labeled internal-testing (debug-signed) artifacts are produced.

## Fail-safe behavior (implemented this phase)

Before: a missing keystore silently fell back to **debug-signing the release
artifacts** — the exact "publish a production release using debug signing"
failure the directive forbids.

Now:

1. `android/app/build.gradle` — the release build type signs with the release
   keystore when its four properties exist, otherwise comes out **UNSIGNED**;
   debug-signing a release requires the explicit opt-in property
   `PRINTELYX_ALLOW_DEBUG_SIGNED_RELEASE` (internal-testing only).
2. `.github/workflows/android-release.yml` — a **signing gate** runs first on
   every `v*` tag build: if any of the four secrets is missing the build fails
   immediately with the exact missing secret names and a pointer to this file.
   A defense-in-depth post-build check also fails if a tagged build ever
   produces a debug-signed APK.
3. Post-build verification on every run: `aapt dump badging` (package/version),
   `apksigner verify --print-certs` (APK), `jarsigner -verify -strict`
   (AAB), plus SHA-256 checksums and build metadata (commit, ref, timestamp)
   written into `checksums.txt` / `build-metadata.txt` and uploaded with the
   artifacts.

## Required GitHub Secrets (exact names and formats)

| Secret | Format | Example generation |
|---|---|---|
| `KEYSTORE_BASE64` | The release keystore file, **base64-encoded**, single line | `base64 -w0 printelyx-release.keystore` (Linux) or `base64 -i printelyx-release.keystore` (macOS) |
| `KEYSTORE_PASSWORD` | Keystore password (plaintext secret) | — |
| `KEY_ALIAS` | Alias of the release key inside the keystore | `printelyx-upload` |
| `KEY_PASSWORD` | Password of that key (may equal the keystore password) | — |

Gradle reads them via `android/gradle.properties` entries
`PRINTELYX_RELEASE_STORE_FILE` / `_STORE_PASSWORD` / `_KEY_ALIAS` / `_KEY_PASSWORD`,
written at build time by the workflow (never committed; `gradle.properties`
in the repo contains none of them).

## Required owner actions (exact)

1. Generate the production keystore on a trusted, offline machine
   (RSA 2048+, validity ≥ 10000 days, unique password per secret):

   ```sh
   keytool -genkeypair -v \
     -storetype PKCS12 \
     -keystore printelyx-release.keystore \
     -alias printelyx-upload \
     -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Back it up in ≥2 offline locations (password-protected, e.g. hardware
   encrypted storage). **The keystore is unrecoverable — losing it means a new
   app identity on the stores.** Store the passwords in the password manager
   together with the backup, not inside the keystore file.
3. Add the four GitHub secrets above (repo → Settings → Secrets and variables
   → Actions). `KEYSTORE_BASE64` is the base64 of the file from step 1.
4. Push the next `v*` tag — the gate now passes and the build produces a
   release-keystore-signed APK + AAB with verified signatures and checksums.

## Backup and rotation procedure

- **Backup**: the keystore file + both passwords, offline, ≥2 locations.
  Quarterly restore-test: `keytool -list -keystore printelyx-release.keystore`.
- **Rotation** (only if the key is compromised): generate a new keystore,
  update the four secrets, and — because Android/store updates must be signed
  with the same key — accept that a rotated key requires a new store listing
  (or Play App Signing key reset where applicable). Document the incident date
  and the new certificate SHA-256 in this file's history.
- **Custody**: only the owner holds the keystore. No copy ever enters this
  repository, a log, or an artifact (the workflow decodes it into the
  ephemeral runner workspace only; artifacts contain only the signed outputs).

## Evidence so far

- Phase 14 artifacts (v0.14.2, run 46669336213) were debug-signed — correctly
  classified then as internal-testing, not shippable (RE-03).
- The new gate/verification steps execute on the next release run; until the
  secrets exist that run is expected to **fail at the gate** with the exact
  missing-secret error — which is the designed, documented behavior.

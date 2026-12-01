# Printelyx (Android)

Production-grade Android application for the Printelyx print-on-demand
platform: consumers discover print shops, upload documents, configure
printing (including mixed color/B&W page ranges), pay through verified
hosted checkout, and track orders to pickup; merchants run their order
queue, pricing and analytics; admins monitor the platform.

## Status

Greenfield Android client built contract-first against the Printelyx
SaaS API (the SaaS itself is a separate repository — connect its
endpoint via the in-app Server setting). See
[docs/android/PHASE_PROGRESS.md](docs/android/PHASE_PROGRESS.md) for
the phase-by-phase record and
[docs/android/KNOWN_LIMITATIONS.md](docs/android/KNOWN_LIMITATIONS.md)
for the honest inventory of what is not implemented.

## Tech

React Native 0.76 (TypeScript, Hermes, new architecture) · strict types
· 130 passing unit tests on pure logic · ESLint clean · dark mode ·
role-aware navigation (consumer / merchant / admin) · hosted-checkout
payments with server-only verification · read-only PrintEXE device
status + pairing.

## Development

```bash
npm install
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm test            # 130 pure-logic unit tests (no device needed)
```

Android (requires an Android SDK): `cd android && ./gradlew assembleDebug`

CI runs all three gates on every push. Full documentation lives in
[docs/android/](docs/android/).

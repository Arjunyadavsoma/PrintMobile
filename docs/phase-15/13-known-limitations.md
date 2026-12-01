# Phase 15.13 — Known Limitations (final)

## Owner-side blockers (cannot be resolved from this environment)

1. **Production signing (RE-03)** — no owner keystore exists; tagged
   production releases fail by design until the secrets are set (02-signing).
2. **Physical device testing** — no hardware; the 9-row device matrix in
   03-device-testing.md is planned but unexecuted (BLOCKED).
3. **Live SaaS environment** — the live E2E tier ran against a LOCAL
   SaaS + PostgreSQL instance (memory storage). A deployed staging/
   production environment + real gateway sandbox remain open (RE-01/RE-05).
4. **Physical printing** — the device protocol is verified with a simulated
   PrintEXE (07); the Windows client binary and any real printer are
   unverified here.
5. **Push notifications** — no FCM infrastructure exists end-to-end (08).

## SaaS-side defects found (reported; local workarounds documented in 07)

- P1 lifecycle: pageCountSource/file-status chain can leave confirmed orders
  with zero print jobs (upstream fix required; local trigger restores intent).
- P2: canTransitionOrder 500s on payment_submitted/queued.
- P3/P4 seed defects: ownerUserId='seed', unregistered paymentProvider.

## App-side accepted limitations

- Tokens in AsyncStorage (S-6, Medium) and no FLAG_SECURE (S-8, Low) —
  documented with upgrade paths.
- The local full native build remains disk-infeasible in this sandbox
  (three measurements; CI is the authoritative builder).

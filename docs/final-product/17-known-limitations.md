# Known Limitations

1. Production signing blocked on the owner keystore (RE-03) — the workflow is
   ready and gated; tagged releases fail closed until secrets exist.
2. Physical Android + Windows + printer validation not executed (no hardware).
3. Push notifications don't exist (13-notifications) — owner FCM project.
4. Staging/production SaaS deployment + gateway sandbox are owner-side
   (RE-01/RE-05); live E2E ran against a locally provisioned instance.
5. App: AsyncStorage tokens (S-6) and no FLAG_SECURE (S-8) — documented
   upgrades.
6. SaaS upstream: 1 pre-existing contract-artifact drift (8ab9f19);
   merchant page-count confirmation still parks a file in 'pending' (the
   auto-extracted main path is fixed; the manual-confirm edge remains).
7. The local sandbox cannot run native Android builds (disk) or Windows/.NET —
   CI is the authoritative builder.

# Release Engineering (honest artifact status)

- Android: android-ci ✅ on main; android-release workflow ready and
  FAIL-CLOSED (tag v* → hard-fails without the owner keystore secrets;
  never silently debug-signs; produces APK/AAB + checksums + metadata when
  secrets exist). **Owner action: set KEYSTORE_BASE64/PASSWORD/ALIAS/
  KEY_PASSWORD → tag v0.x.0.** Until then: NO production artifact exists.
- SaaS: deployed from main (live); the phase-16 branch must be merged +
  redeployed for the deployment to work end-to-end (see 15).
- PrintEXE: windows-build + msi-validation green on `4503e1c` — signed
  installer candidate status is upstream's to confirm; not reproducible
  in this environment.
No fabricated signatures anywhere: unsigned paths are explicitly labeled.

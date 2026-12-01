# Final Product Acceptance

## Gates (Phase 15–22 framework)

1. **Android** ✅: production config enforced (allowlisted HTTPS-only),
   fail-safe signing ready, builds/CI green, auth + customer + merchant
   flows live-verified, permissions minimal + regression-tested, no open
   Critical/High.
2. **SaaS** ✅ (as far as locally verifiable): DB integrity against a real
   PG, authorization live-verified, uploads/pricing/order transitions safe,
   payment state verified, logging with correlation IDs.
3. **Payment** ✅ for the manual-UTR model (signatures/idempotency/amounts
   live-verified); external-gateway sandbox owner-side.
4. **PrintEXE protocol** ✅ live-verified with a simulated device (pairing,
   auth, heartbeat, claims, no-double-dispatch, uncertain outcomes,
   reconciliation); the Windows binary runs green in its own CI.
5. **Complete integration** ✅ customer→merchant→device-protocol chain
   against a real backend; physical print execution NOT verified (no
   printer).
6. **Release** ⚠️: everything ready except the owner keystore.

## Classification: READY FOR INTERNAL TESTING

Closed-beta blockers are all external inputs: owner keystore, staging/
production deployment + gateway sandbox, a physical device pass, real
PrintEXE/printer execution. All engineering executable from this environment
is complete and evidence-backed (docs/phase-15/* + this set).

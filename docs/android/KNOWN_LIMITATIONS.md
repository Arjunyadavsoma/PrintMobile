# Known Limitations

Honest inventory of what is NOT implemented and why. None of these are
faked.

| Area | Limitation | Reason / Tracking |
|---|---|---|
| Real backend data | App cannot show real shops/orders until a Printelyx SaaS API is configured (Server setting) or the SaaS repo is connected | TD-001/TD-002 by design: no mock data layer |
| Google sign-in | Not rendered yet | Backend OAuth contract not connected; will not ship a dead button (EXISTING_FEATURE_MATRIX) |
| PDF thumbnails | Preview shows the page plan (classified page grid), not rendered thumbnails | No page-image endpoint in contract v1; DOCUMENT_PIPELINE.md §5 |
| Maps view | Shop details show address + external directions deep link, not an embedded map | Native maps dependency intentionally deferred (ADR-001 whitelist); directions work via Google Maps |
| Push delivery | Notification center works; device push requires FCM credentials | RE-04 |
| Biometric unlock | Not implemented | No supported backend flow; a local biometric check is not authentication (brief §7.5) |
| Account deletion | Not offered in UI | Backend contract pending; will not ship a destructive no-op |
| Ticket history in Support | Support offers FAQs + email reporting | Backend ticket API not in contract v1 (TD-001) |
| Upload resume across restarts | Interrupted uploads surface as failed with retry | Session-scoped uploads; background upload infrastructure intentionally out of scope |
| Realtime order updates | Tracking polls every 10s while active; no websocket live push | Socket.IO realtime is deferred until the PrintEXE/SaaS realtime contract is verified (PRINTEXE_INTEGRATION.md §5) |
| Haptics | Not implemented | Minimal battery/noise value for this product; native module intentionally not added |
| PrintEXE control | Android shows status + pairing only | Remote control from mobile is explicitly out of scope (brief Phase 9) |
| Admin config editing | Read-only notice screen | No platform-config API exists; configuration never ships client-side |

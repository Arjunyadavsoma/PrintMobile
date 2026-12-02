# E2E Acceptance (Phase 30.1 evidence)

Same journey, two builds — the decisive matrix (deployed-journey probe,
committed as tests/live/deployed-journey.live.test.ts):

| Journey step | Local @ SaaS 2134dde (FIXED) | Deployed main @ 94e9192 |
|---|---|---|
| Register merchant + shop | ✅ | ✅ |
| Configure pricing | ✅ | ✅ |
| Discover shops / upload 2-page PDF / server counts | ✅ | ✅ (pageCount=2) |
| Server quote 400 paise / place | ✅ | ✅ |
| **P1** checkout trusts server-extracted count | ✅ direct | ❌ blocked → merchant confirm workaround required |
| UTR → SUBMITTED (never paid) | ✅ | ✅ |
| Owner confirm-payment → CONFIRMED | ✅ | ✅ |
| **P1b** paid order → queued print tasks | ✅ tasks built | ❌ ZERO tasks (order can never print) |
| **P2** merchant start transition | ✅ | ❌ HTTP 500 (canTransitionOrder crash) |
| Full 42-test live tier | **42/42 PASS** | 6/41 fixture-independent subset (seed-dependent tests need the local DB fixture) |

Conclusion: the deployed build cannot complete a customer order end to
end; the fixed branch can — **one merge + redeploy away**. Payment
invariants hold on BOTH builds (never fabricated).

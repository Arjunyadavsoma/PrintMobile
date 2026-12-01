# PrintEXE Setup (Windows companion)

The Windows companion (repo `Arjunyadavsoma/PrintEXE`) pairs via the ticket
flow (see 10) and executes print jobs. Its CI (GitHub Actions,
`windows-build` + `msi-validation` on windows runners) is green on recent
commits (`6fd6cc1` both workflows success; `4503e1c` ran during this
report). Runtime on Windows: .NET, local DPAPI-protected credential storage,
persistent local queue. What is verified from HERE: the SaaS-side protocol
(paired device tokens, claims, status reports, uncertain outcomes) via a
simulated device — the real Windows binary and physical printing are NOT
verified in this environment (no Windows host/printer).

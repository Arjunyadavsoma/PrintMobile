# PrintEXE Integration (Windows companion)

PrintEXE is upstream-owned this phase (device-linking work landed at
`4503e1c`). Its own CI is green: `windows-build` ✅ (run 46758559951) and
`msi-validation` ✅ (run 46758559913) on windows runners. What is verified
from this environment: the SaaS-side protocol (pairing/auth/heartbeat/
claims/status/revocation/reconciliation — live E2E with a simulated
device) and the contract compatibility after upstream's device-linking
change. NOT verified here (no Windows host, no printer): the running
binary, its durable local queue on a real machine, DPAPI secret storage at
runtime, MSI install/upgrade/uninstall behavior, and physical printing —
see 10-physical-printer-validation.md for the exact blocked matrix.

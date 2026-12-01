# System Architecture (verified state)

Printelyx — local printing marketplace. Three repositories, one product:

- **Android** (`Arjunyadavsoma/PrintMobile`, RN 0.76): customer app (guest-first
  ordering, token-secure tracking) + merchant app (owner/operator) + admin app.
- **SaaS** (`Arjunyadavsoma/printshop-saas`, Next.js + Prisma + PostgreSQL):
  the single authoritative source of truth — auth, roles, order ownership,
  pricing (integer paise), page counts, payment state, print-job lifecycle.
- **PrintEXE** (`Arjunyadavsoma/PrintEXE`, Windows/.NET): the shop's printing
  companion — device pairing, authenticated job claims, downloads with
  SHA-256 verification, print execution, status reporting, reconciliation.

Flow (each arrow live-verified in Phase 15's 41-test E2E tier against a real
SaaS + PostgreSQL): customer discovers shop → chunked upload (2 MiB +
sha256) → server parses pages (pdf-lib) → server quote → placement → UPI
checkout → UTR submission → shop owner confirms → print tasks built → device
claims (no double-dispatch) → prints → reports status → uncertain outcomes
park for operator reconciliation → customer tracking reflects every step.

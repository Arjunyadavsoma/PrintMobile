# Architecture Decision — Printelyx Android Application

- **Decision ID:** ADR-001
- **Status:** Accepted for Phase 1+
- **Date:** 2026-12-01
- **Supersedes:** None (first decision; no prior implementation exists — see `REPOSITORY_AUDIT.md`)

## 1. Context

The brief (Phase 2, "Initial Architecture Decision") requires choosing between
Capacitor, React Native, and Kotlin/Jetpack Compose **after** inspecting the
actual repository. The audit found this repository contains no existing
Android project, no Capacitor configuration, and no Printelyx web application
source — only the engineering brief itself. The Printelyx SaaS (Next.js,
Supabase, Prisma, ~124 API routes) lives in a separate repository that is not
connected here.

Therefore the default direction ("preserve the existing Capacitor
implementation") has no implementation to preserve. The decision is made
from a clean slate against the brief's mandatory criteria.

## 2. Decision

**Build the Printelyx Android application with React Native (bare workflow,
TypeScript), using:**

| Concern | Choice |
|---|---|
| Framework | React Native 0.76.x, bare workflow (no Expo runtime) |
| Language | TypeScript, strict mode, no `any` in the API layer |
| Navigation | `@react-navigation/native` v7 (native-stack + bottom-tabs) |
| State | React context for UI state, `zustand` for session/order stores |
| Networking | Typed `fetch` client (no axios) with AbortController timeouts |
| Persistence | `@react-native-async-storage/async-storage` for session tokens; no on-device database |
| Native modules (whitelist) | screens, safe-area-context, async-storage, vector-icons, document-picker, geolocation, image-picker |
| Build | Gradle (AGP via RN 0.76 gradle plugin), Hermes, new architecture enabled |
| CI | GitHub Actions: JS checks on every push/PR; native build + lint on workflow dispatch and tags |

## 3. Options analysis

Scored 1–5 (5 best) against the brief's mandatory criteria.

| Criterion | Capacitor | React Native | Kotlin/Compose |
|---|---|---|---|
| Development cost (from empty repo) | 2 — requires building a full web app first, which does not exist here | **4** — single codebase, screens built directly | 3 — single platform, but all business logic duplicated in Kotlin |
| Existing code reuse | 1 — the web app to wrap is not in this repo | **3** — no UI reuse either, but the typed API/domain layer ports 1:1 to a future web client | 1 — no reuse of anything |
| UI performance | 2 — WebView rendering | **4** — native views | **5** |
| Native capabilities | 3 — via plugins | **4** — via the whitelisted modules, all mainstream | **5** |
| Offline support | 2 | **4** — full control of caching/persistence | **4** |
| Testing | 2 — web tests only, device testing awkward | **4** — tsc/eslint/jest locally; CI gradle build; instrumentation possible | **4** — best-in-class tooling but slower loop |
| Maintenance | 3 | **4** — one language across future clients | 3 — Kotlin-only, duplicated domain logic |
| Upgrade strategy | 3 | **4** — bare RN follows upstream template diffs | **5** — platform-first |
| Long-term scalability | 3 | **4** — shared TypeScript domain with any future Printelyx web rewrite | 3 |
| Compatibility with PrintEXE integration surface | 3 | **4** — Socket.IO-style realtime client available in TS if the protocol requires it | 4 |
| Verifiability in the available engineering environment | 2 — requires a web app plus shell | **5** — type-check/lint/unit-test gates run in this sandbox and in CI from day one | 2 — no Android toolchain here; first feedback only in CI |
| **Total** | **28** | **47** | **40** |

### Why not Capacitor
Capacitor's entire value proposition is wrapping an existing web application.
There is no web application in this repository to wrap. Choosing Capacitor
would mean first building a Printelyx web app inside the Android repo — a
larger project than the brief, contradicting "protect the existing SaaS"
(the SaaS is elsewhere) and "do not introduce unnecessary dependencies."

### Why not Kotlin/Jetpack Compose
Kotlin/Compose produces the best raw Android UI, but it strands all
integration code (API client, contracts, pricing display logic, page-range
rules) in Kotlin, where none of it can be shared with the Printelyx web
stack the SaaS already uses, and where none of it can be type-checked or
unit-tested in the environment this project is actually being built in.
Every iteration would wait on a full Gradle/AGP round-trip.

### Risks and mitigations
- **RN version churn** — pinned versions in `package.json`; upgrades are
  explicit, reviewed template diffs.
- **Native module risk** — a whitelist of seven mainstream modules; anything
  else requires an ADR addendum.
- **If the SaaS repo is later connected and product prefers a WebView wrap** —
  the domain layer (`src/core`, `src/services/api`) is framework-free by
  design and ports to Capacitor unchanged; only the screen layer is RN-specific.

## 4. Consequences

1. `android/` is a standard bare-RN 0.76 template (Kotlin), committed in this
   phase so CI can build from day one.
2. `src/core/` and `src/services/api/` must never import `react-native` — they
   are pure TypeScript, compiled and unit-tested with `tsc` + `node --test`
   without an Android toolchain. All React Native touchpoints live in
   adapters (`src/services/storage/`, UI stores, screens).
3. The API layer is contract-first: every endpoint is recorded in
   `API_INTEGRATION_MATRIX.md` with a verification status. No mock data layer
   exists or will be added (see `TECHNICAL_DEBT.md` TD-002).
4. Local phase gates are `tsc --noEmit`, `eslint`, and `node --test`; native
   build verification runs in GitHub Actions and is reported per phase.

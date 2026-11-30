# 17 — Phase 1 Implementation Readiness Checklist

**Related:** [11 Roadmap](11-product-roadmap.md) §2 (P1 scope) · [16 Open Decisions](16-open-decisions-register.md) · [13 Environment](13-dev-environment-tooling.md)

Phase 1 = **Platform Foundation & Migration**. It does not include commercial domain logic (identity roles/permissions, providers, catalog, booking) beyond authentication core, consistent with BMS-R07 [APPROVED]: "No temporary business logic may be built on guessed domain contracts".

Status legend: ☐ not done · ☑ done in Phase 0.

---

## A. Owner approvals (gate) — status 2026-11-29

Approved by the owner on 2026-11-29 (see [18](18-decision-reconciliation-review.md) and [19](19-phase-0-completion-report.md)).

| # | Item | Status |
|---|---|---|
| A1 | Documentation supersession method: ADRs + superseded notices | ☑ ADR-0001..0005 |
| A2 | One Flutter Web app delivering two independent dashboards | ☑ ADR-0002 |
| A4 | Authentication and token-storage principles | ☑ ADR-0004 |
| A5 | RFC 9457 errors with stable `code`; no success envelope | ☑ ADR-0005 |
| A8 | Backend workspace `backend/api` | ☑ ADR-0001 |
| A10 | Claude Code instructions and `DESIGN.md` activated after C-20..C-27 | ☑ |
| — | Corrections C-01..C-11, C-20..C-27; D-04..D-09 recorded | ☑ |

Deferred, not Phase 1 blockers: A3 (Organization mapping — before Phase 2), A6 (customer sign-in methods), A7 (stage mapping), A9 (auth branch — before dashboard auth task), Redis/broker, exact web cookie configuration (before auth-contract freeze), pagination (first list endpoint), retiring `backend/functions`.

## B. Phase 0 completion evidence

| # | Item | Status |
|---|---|---|
| B1 | Repository audited ([01](01-repository-audit-report.md)) | ☑ |
| B2 | Firebase inventory complete ([03](03-firebase-dependency-inventory.md)) | ☑ |
| B3 | Target backend documented ([04](04-target-backend-architecture.md)) | ☑ |
| B4 | Approved business rules mapped, none changed ([05](05-database-domain-mapping.md)) | ☑ |
| B5 | Four locales and RTL addressed ([08](08-localization-rtl-architecture.md)) | ☑ |
| B6 | Adaptive themes defined ([09](09-adaptive-theme-architecture.md)) | ☑ |
| B7 | All 30 features placed ([11](11-product-roadmap.md)) | ☑ |
| B8 | UI Skills integration documented ([10](10-design-system-ui-skills-plan.md)) | ☑ |
| B9 | Parallel boundaries defined ([12](12-parallel-development-plan.md)) | ☑ |
| B10 | Claude instructions prepared ([14](14-claude-code-instructions-plan.md), drafts) | ☑ |
| B11 | Open decisions listed ([16](16-open-decisions-register.md)) | ☑ |
| B12 | No existing file modified; nothing committed | ☑ |

## C. First Phase 1 tasks (in order, after gate A)

| # | Task | Stream | Exit evidence |
|---|---|---|---|
| C1 | Write ADR-0001..0004; add superseded-section banners to affected documents; fix CF-04, CF-13 | Contracts | Docs PR merged |
| C2 | Toolchain verification spike: Node LTS, NestJS, Prisma (multi-schema, interactive tx, `FOR UPDATE`), Jest+Supertest, PostgreSQL; record pinned versions | Backend | `backend/api/TOOLCHAIN.md` with evidence |
| C3 | Adopt `CLAUDE.md`, `.claude/rules/*`, `DESIGN.md`, `CODEOWNERS` | Platform | Files at target paths |
| C4 | Docker Compose (`core`, `backend`, `mock` profiles) | Backend | `docker compose up` healthy |
| C5 | NestJS skeleton: config, health, problem-details filter, request-id, locale, logging with redaction, `api` + `worker` entry points, module boundary check | Backend | CI green |
| C6 | Prisma baseline: platform tables (outbox, processed events, idempotency) + migration roles | Backend | Migration + integration tests |
| C7 | Contracts workspace: OpenAPI root, error registry, Spectral ruleset, oasdiff, Prism; auth contract (sign-up, sign-in, refresh, sign-out, Google, me) | Contracts | C1 checkpoint for auth slice |
| C8 | Auth core implementation (users, credentials, sessions, refresh rotation, Google ID-token verification, email verification/reset via outbox + Mailpit). **No roles/permissions catalogue** | Backend | e2e + security tests |
| C9 | `app_network`, `app_core` failure extensions, `fusha_api_client` generation | Platform | Package tests |
| C10 | Dashboard: port session work from the old branch to `ApiAuthRepository`; sign-in UI via flutter-modern-ui workflow | Dashboard | C3 checkpoint, UI verified |
| C11 | Four-locale ARB setup in both apps + CI completeness checks; Hebrew font; script-based typography; locale preference | Platform | CI checks active |
| C12 | Theme preference wiring (system/light/dark) + `AmbientPalette` neutral skeleton | Platform | Resolver unit tests |
| C13 | Design-system repairs DS-04, DS-05 (RTL defects) | Platform | Verified screenshots |
| C14 | Reduce `firebase_backend` to FCM-only facade (no app consumer yet) | Platform | Package compiles; Firebase auth/Firestore/Storage removed |
| C15 | CI: run on all PR targets; new backend and contracts workflows; secret scanning | Platform | Workflows active |

## D. Decisions needed during Phase 1 (not gates for its start)

P0-OD-02, 03, 05, 06, 09, 11, 12, 15–19, 22, 24, 27, 28, 40, 41 and AUTH-07/AUTH-09 transformations. In parallel, the owner should progress **AUTH-01..AUTH-06, AUTH-11, PROV-01, PROV-05** so Phase 2 can begin immediately after Phase 1.

## E. Readiness assessment

| Dimension | Assessment |
|---|---|
| Architecture direction | Ready (ADR-0001) |
| Environment and tooling | Ready to start (C2 verification is the first task) |
| Contracts | Strategy ready; first contract (auth) can be drafted immediately after A9 |
| Domain rules for Phase 1 scope | Sufficient (auth core does not need the permission catalogue) |
| Domain rules for Phase 2+ | **Not ready** — AUTH and PROV blocking items open |
| Flutter | Ready; reusable session code exists on the unmerged branch |
| Localization | Ready for infrastructure; dialect reviewers needed (P0-OD-24) |
| Risk posture | Acceptable with R-01, R-03, R-07 actively managed |

**Conclusion:** Gate A is satisfied; Phase 1 is authorized. Phase 2 remains blocked until A3 and the AUTH/PROV blocking items are decided.

## F. Status update 2026-11-30 (authentication core)

| # | Status | Evidence |
|---|---|---|
| Auth-contract freeze gate (exact web cookie configuration) | ☑ Decided (D-A1, R-05) | [16](16-open-decisions-register.md) §6; ADR-0004 amendment |
| C6 (outbox subset) | ☑ `outbox_events` and the in-process dispatcher. Processed-events and idempotency tables are not needed yet (D-A7) | `backend/prisma/migrations`, `backend/packages/shared/src/outbox` |
| C7 (auth contract) | ☑ Management frozen: sign-up, sign-in, Google, refresh, sign-out, sign-out-all, email verification, password reset, me. ☐ Customer: draft until A6 | `backend/contracts/openapi/v1/management/paths/auth.yaml` |
| C8 (auth core) | ☑ Implemented with unit, e2e and PostgreSQL integration tests. No roles or permissions | `backend/packages/modules/identity` |
| C10 (dashboard sign-in) | ☐ Next. The port of the old branch (A9) can start against the frozen Management contract | — |

Phase 1 readiness: the Management authentication path is unblocked end to end on the backend. Remaining Phase 1 items: C9 (generated Dart client), C10, A6 for the Customer contract, and rate limiting (API-09) before public launch. Phase 2 decisions are deferred ([16](16-open-decisions-register.md) §6.3).

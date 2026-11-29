# Fusha — Phase 0 Architecture Audit & Migration Blueprint

> **Path note (2026-11-29):** this report uses the repository layout as it was when written. The layout was later reorganized into `backend/` and `mobile/` projects (ADR-0006). See the path mapping in the root `README.md`.

**Status:** Phase 0 complete (owner approval 2026-11-29). Decisions approved on that date are recorded in `docs/adr/` and `docs/backend/OPEN_DECISIONS.md` §16; everything else here keeps its label below.
**Date:** 2026-11-29
**Audited revision:** branch `feature/backend-foundation` at `b82a682` (clean working tree), plus read-only inspection of `main`, `chore/backend-foundation` and the unmerged `feature/management-dashboard-auth-session`.
**Scope:** Planning and documentation only. No application code, configuration, dependency, schema or existing document was changed.

---

## 1. How to read this package

Every statement in this package is labelled with one of five classes. Do not treat a lower class as a higher one.

| Label | Meaning | Source of authority |
|---|---|---|
| **[APPROVED]** | A decision recorded as accepted in repository documents (`docs/product`, `docs/backend`) | The cited repository document |
| **[DIRECTIVE]** | A decision stated as final by the owner. Since 2026-11-29 these are recorded in `docs/adr/` | ADRs |
| **[FACT]** | Verified current state of the repository | Files and git history inspected during the audit |
| **[REC]** | A recommendation made by this blueprint | This package; requires approval |
| **[OPEN]** | Unresolved decision | [16 — Open Decisions Register](16-open-decisions-register.md) |
| **[FUTURE]** | Work intentionally placed in a later phase | [11 — Roadmap](11-product-roadmap.md) |

Where a [DIRECTIVE] contradicts an [APPROVED] decision, the conflict is recorded in [16 — Open Decisions Register](16-open-decisions-register.md) §3 (Conflict Register). This package does not silently resolve conflicts; it proposes resolutions for owner approval.

## 2. Document index

| # | Document | Purpose |
|---|---|---|
| 01 | [Repository Audit Report](01-repository-audit-report.md) | What exists today, verified |
| 02 | [Current Architecture Assessment](02-current-architecture-assessment.md) | Strengths, gaps and debts of the current state |
| 03 | [Firebase Dependency Inventory](03-firebase-dependency-inventory.md) | Every Firebase occurrence with keep/replace/remove disposition |
| 04 | [Target Backend Architecture](04-target-backend-architecture.md) | NestJS modular monolith blueprint |
| 05 | [Database & Domain Mapping](05-database-domain-mapping.md) | PostgreSQL/Prisma strategy and mapping of approved domain rules |
| 06 | [Flutter Integration Blueprint](06-flutter-integration-blueprint.md) | Customer Mobile and Management Dashboard migration |
| 07 | [API Contract Strategy](07-api-contract-strategy.md) | REST, OpenAPI, errors, pagination, versioning |
| 08 | [Localization & RTL Architecture](08-localization-rtl-architecture.md) | Four locales, RTL/LTR, formatting |
| 09 | [Adaptive Theme Architecture](09-adaptive-theme-architecture.md) | Light/dark/system/adaptive, weather and season |
| 10 | [Design System & UI Skills Integration](10-design-system-ui-skills-plan.md) | Audit of `design_system` and the `flutter-modern-ui` workflow |
| 11 | [Product Roadmap (30 features)](11-product-roadmap.md) | Phased, dependency-aware roadmap |
| 12 | [Parallel Development Plan](12-parallel-development-plan.md) | Contract-first streams, worktrees, ownership |
| 13 | [Development Environment & Tooling](13-dev-environment-tooling.md) | Docker, toolchain pinning, CI |
| 14 | [Claude Code Instructions Plan](14-claude-code-instructions-plan.md) | `CLAUDE.md` and `.claude/rules` strategy |
| 15 | [Migration Risks & Mitigation](15-migration-risks.md) | Risk register |
| 16 | [Open Decisions Register](16-open-decisions-register.md) | New decisions, conflicts, carried-forward items |
| 17 | [Phase 1 Readiness Checklist](17-phase-1-readiness-checklist.md) | Gate for starting Phase 1 |
| 18 | [Decision Reconciliation Review](18-decision-reconciliation-review.md) | Classification of decisions against repository evidence |
| 19 | [Phase 0 Completion Report](19-phase-0-completion-report.md) | Corrections applied, remaining blockers |

### Activated instruction files

The Phase 0 drafts were corrected (C-20..C-27) and activated on 2026-11-29. The draft copies were removed so there is a single source of truth:

| File | Purpose |
|---|---|
| `/CLAUDE.md` | Project instructions |
| `/.claude/rules/architecture.md`, `backend.md`, `flutter.md`, `api-contracts.md`, `testing.md` | Scoped rules |
| `/DESIGN.md` | Design contract for the `flutter-modern-ui` workflow |

## 3. Relationship to existing authoritative documents

This package **does not replace** any existing document. The following remain authoritative for the domain rules they record:

- `docs/product/PRD.md` — product scope, roles, MVP.
- `docs/backend/DATA_MODEL.md` — domain entities, fields, invariants.
- `docs/backend/BACKEND_ARCHITECTURE.md` — module ownership, booking/capacity/attendance protocols.
- `docs/backend/OPEN_DECISIONS.md` — accepted review principles and open items.
- `docs/backend/SECURITY_RULES.md`, `docs/backend/API_CONTRACTS.md` — security and contract requirements.

However, those documents are written for a **Firebase-first** platform (Cloud Functions, Firestore, Firebase Auth, Cloud Storage). The owner's Phase 0 directive replaces that platform with NestJS, PostgreSQL, Prisma, backend-managed auth and S3-compatible storage. The infrastructure-specific parts of those documents therefore need a formal superseding decision. The domain rules (booking, capacity, attendance, provider approval, authorization dimensions) are preserved and re-mapped in [05](05-database-domain-mapping.md). See conflict `CF-01` in [16](16-open-decisions-register.md).

## 4. Headline findings

1. **Platform conflict.** All approved backend documents mandate Firebase-first; the brief mandates NestJS/PostgreSQL. A superseding ADR is required before Phase 1 (`CF-01`).
2. **Firebase footprint is small and easy to remove.** No application imports Firebase on the audited branch. Firebase lives in `packages/firebase_backend` (unused by apps), the `backend/functions` scaffold (no exported functions), and the unmerged dashboard auth branch.
3. **Approved authorization safeguards were not fully recorded in the repository** (separation of duties, last Super Admin protection, delegation ceiling, independent prior approval, explicit reactivation, profile completion vs onboarding). They are approved principles, now recorded in ADR-0003 and `OPEN_DECISIONS.md` §16.2 (`CF-05`).
4. **Domain design is strong; schema is not frozen.** Booking, capacity, idempotency and attendance protocols are detailed and transfer well to PostgreSQL. Identity/permission schemas (AUTH-01..AUTH-11) remain the main blockers for Phase 2, not Phase 1.
5. **Localization is two locales today** (`ar`, `en`) with generic Arabic copy. Hebrew has no font coverage; Saudi Arabic is not present.
6. **The design system is a real asset** (9 component families, tokens, light/dark, 11 component test files) but has no `DESIGN.md`, a placeholder README, no Hebrew typography and one known RTL defect.

# 02 — Current Architecture Assessment

**Related:** [01 Audit](01-repository-audit-report.md) · [04 Backend](04-target-backend-architecture.md) · [06 Flutter](06-flutter-integration-blueprint.md) · [15 Risks](15-migration-risks.md)

---

## 1. Summary verdict

The repository is an **early, disciplined foundation**: almost no product behavior exists, but boundaries, conventions and domain rules are unusually well defined. The migration cost is therefore low in code and **high in documentation**: the code to replace is small, while about 6,800 lines of approved design documents assume a Firebase platform and must be re-based without losing their domain rules.

| Area | Maturity | Migration impact |
|---|---|---|
| Product definition (PRD) | Good for MVP; vision features 1–30 absent | Roadmap extension ([11](11-product-roadmap.md)) |
| Domain rules (booking, capacity, attendance, provider approval) | Strong, detailed, tested-by-design | Preserved; re-mapped to PostgreSQL ([05](05-database-domain-mapping.md)) |
| Authorization model | Principles accepted; schemas open | Platform-neutral; transfers directly |
| Backend implementation | Scaffold only | Replace scaffold with NestJS |
| Data platform | Firestore design only, nothing deployed | Replace with PostgreSQL + Prisma |
| Flutter app shells | Clean, minimal | Keep; add networking/session layers |
| Design system | Substantial | Keep and extend ([10](10-design-system-ui-skills-plan.md)) |
| Localization | 2 locales, 3 keys/app | Extend to 4 locales ([08](08-localization-rtl-architecture.md)) |
| CI | Basic, `main`-only | Extend ([13](13-dev-environment-tooling.md)) |

## 2. Strengths to preserve

1. **Platform-independent domain rules.** `BACKEND_ARCHITECTURE.md` §3.1 and §21 already require the domain/application layers to be free of Firebase types and anticipate a NestJS migration. Most rules survive the platform change unchanged.
2. **Precise booking/capacity semantics** (holds, conversion, release exactly once, derived availability, expiration effective before cleanup, inconsistent-state handling, the transition table in `BACKEND_ARCHITECTURE.md` §8.9).
3. **Participant-level attendance model** with claim/lease/fencing finalization, durable group check-in, independent ticket lifecycle.
4. **Three-dimension authorization** (platform role, provider membership role, granular permission) with "context is never a grant" (AUTH-11).
5. **Scope discipline** (BMS-R08: no speculative abstractions) and explicit Definition of Done (BMS-R06).
6. **Clean Flutter shells**: feature-first folders, `get_it`, `go_router`, `gen-l10n`, workspace resolution, a pure-Dart `app_core` with a sealed `Result`.
7. **Design system** with tokens, theme extensions, responsive helpers and tested components.
8. **Strict TypeScript settings** and pinned toolchain discipline in `backend/functions` (transferable practice).

## 3. Gaps and debts

### 3.1 Platform-level

| ID | Gap | Consequence | Addressed in |
|---|---|---|---|
| G-01 | Approved backend docs are Firebase-first | Every Firestore-, Callable-, Rules- and App-Check-specific item is obsolete or must be transformed | [16](16-open-decisions-register.md) CF-01, §5 |
| G-02 | No API contract artifact | Clients cannot be built in parallel | [07](07-api-contract-strategy.md) |
| G-03 | No relational schema or migration strategy | Phase 2+ cannot start | [05](05-database-domain-mapping.md) |
| G-04 | Identity/permission schemas open (AUTH-01..AUTH-11) | Blocks Identity & Providers phase, not Foundation | [16](16-open-decisions-register.md) §5 |
| G-05 | No reliable background-processing design for a non-Firebase runtime | Outbox, expiration, finalization workers need a host | [04](04-target-backend-architecture.md) §9 |

### 3.2 Flutter-level

| ID | Gap | Detail |
|---|---|---|
| G-10 | No networking layer | No HTTP client, interceptors, token handling, error mapping |
| G-11 | No session/auth state in either app (on this branch) | Unmerged branch has a usable `SessionCubit` pattern |
| G-12 | `Failure` hierarchy lacks API-specific cases | No `code`-bearing conflict, not-found, rate-limit, forbidden distinction |
| G-13 | Locale hard-coded to `ar`; no user locale preference | No persistence, no switching |
| G-14 | `AppTypography` chooses font by `languageCode == 'ar'` only | Hebrew falls back to Inter, which has no Hebrew glyphs |
| G-15 | Theme mode hard-coded to `ThemeMode.system`; `AppThemeMode` enum exists but is unused | No preference persistence, no adaptive layer |
| G-16 | `firebase_backend` bundles Auth/Firestore/Storage with FCM | Must be reduced to FCM only |
| G-17 | `shared_models`, `shared_services`, `shared_widgets` are empty | Fine by design; risk of misuse during migration |

### 3.3 Design-system-level

See [10](10-design-system-ui-skills-plan.md) §2.3 for the full list. Highlights: no `DESIGN.md`; placeholder README; `AppNotificationBadge` uses `Positioned(right:)` (not RTL-aware); `AppActionCard` uses `Icons.arrow_forward_ios_rounded` without direction handling; `warning` equals brand `orange`; component-level color constants in `AppColorsExtension` are not centralized in `AppColors`.

### 3.4 Process-level

| ID | Gap |
|---|---|
| G-20 | No `CLAUDE.md` / `.claude/rules` — decisions live only in long documents |
| G-21 | CI triggers only for `main`; feature-to-feature PRs are unchecked |
| G-22 | Documentation hygiene issues (missing `README_AR.md`, duplicate section numbers) |
| G-23 | Backend unit tests use Vitest; the brief mandates Jest/Supertest subject to verification |

## 4. Architecture fit of existing decisions to the new platform

| Approved decision family | Platform-specific? | Disposition |
|---|---|---|
| CAP (capacity principles 1–9) | No | Preserve verbatim; implement with PostgreSQL row locks and constraints |
| BKG-R01..R08 (booking lifecycle, snapshots, financial separation) | No | Preserve |
| ATT-R01..R13 (tickets, check-in, finalization) | Mostly no; claim/lease protocol was shaped by Firestore contention | Preserve semantics; implementation mechanics re-expressed ([05](05-database-domain-mapping.md) §7) |
| PROV principles 1–9 | No (except "Firestore transaction" wording) | Preserve; "Firestore transaction" becomes "database transaction" |
| AUTH principles 1–11 | Partially (custom claims, App Check) | Preserve dimensions; replace claims/App Check mechanics |
| DATA-R01..R12 | Largely Firestore-specific | Re-express: public/private projection, default-deny client access becomes "no direct database access by clients" |
| API-R01..R10 | Transport-specific parts (Callable default) | Preserve principles; transport becomes REST `/api/v1` |
| BMS-R01..R08 | No | Preserve (MVP scope and sequencing) |
| §15 workspace path `backend/functions` | Yes | Superseded; new path proposed ([04](04-target-backend-architecture.md) §2) |

The detailed per-item mapping is in [16](16-open-decisions-register.md) §5.

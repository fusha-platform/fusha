# 12 — Parallel Development Plan

**Related:** [07 API Contracts](07-api-contract-strategy.md) · [13 Environment](13-dev-environment-tooling.md) · [14 Claude Code](14-claude-code-instructions-plan.md) · [11 Roadmap](11-product-roadmap.md)

Four streams work in parallel on a contract-first basis. **Security-sensitive logic (capacity, booking state, authentication, authorization) is server-authoritative; clients never implement it** [APPROVED].

---

## 1. Streams and ownership [REC]

The Provider Dashboard and Platform Admin Dashboard are independent dashboards (ADR-0002); inside S4 they keep separate feature trees so that two sub-streams can work without touching each other's files.

| Stream | Owns (write access by default) | Reads |
|---|---|---|
| **S1 Contracts** | `contracts/**`, error-code registry, `docs/phase-0` successors (ADRs) | Everything |
| **S2 Backend** | `backend/api/**`, `docker/**` (backend services), `.github/workflows/backend-*.yaml` | `contracts/**` |
| **S3 Customer Mobile** | `apps/customer_mobile/**` | `contracts/**`, shared packages |
| **S4 Management Dashboard** | `apps/management_dashboard/**` | `contracts/**`, shared packages |
| **Shared (platform owner, rotating)** | `packages/**`, root `pubspec.yaml`, `.github/workflows/ci.yaml`, `CLAUDE.md`, `.claude/**`, `DESIGN.md` | — |

**Shared-package rule:** changes to `packages/**` are small, separate PRs merged *before* the dependent app PR. Two streams never edit the same package in parallel; the platform owner sequences them. Generated `packages/fusha_api_client` is changed only by the regeneration script after a contract merge.

A `CODEOWNERS` file (Phase 1) encodes this table.

## 2. Branch and worktree strategy [REC]

```text
main                          protected; PR + green CI required
├── contracts/<slice>         S1, short-lived
├── backend/<slice>           S2
├── mobile/<slice>            S3
├── dashboard/<slice>         S4
└── platform/<change>         shared packages / tooling
```

Local worktrees (one per stream) avoid branch switching and accidental cross-edits:

```text
git worktree add ../fusha-wt-contracts contracts/<slice>
git worktree add ../fusha-wt-backend   backend/<slice>
git worktree add ../fusha-wt-mobile    mobile/<slice>
git worktree add ../fusha-wt-dashboard dashboard/<slice>
```

Claude Code sessions run one per worktree; each session's instructions ([14](14-claude-code-instructions-plan.md)) restrict it to its stream's paths. Branch naming replaces the current `feature/*`/`chore/*` mix going forward; existing branches are left as they are.

## 3. Slice lifecycle and integration checkpoints

```mermaid
sequenceDiagram
  participant S1 as Contracts
  participant S2 as Backend
  participant S3 as Mobile
  participant S4 as Dashboard
  S1->>S1: Contract PR (spec + examples + error codes)
  S2-->>S1: review
  S3-->>S1: review
  S4-->>S1: review
  S1->>S1: merge = Checkpoint C1 (contract frozen for slice)
  par build in parallel
    S2->>S2: implement; generated spec must equal contract
    S3->>S3: build against mock server
    S4->>S4: build against mock server
  end
  S2->>S2: merge = Checkpoint C2 (backend conforms, tests green)
  S3->>S2: integrate against local Docker backend
  S4->>S2: integrate against local Docker backend
  Note over S2,S4: Checkpoint C3: end-to-end slice demo + negative auth tests
```

| Checkpoint | Definition of done |
|---|---|
| C1 Contract frozen | Spectral clean; examples for success + each error; owning module, auth, idempotency, side effects documented; three stream reviews |
| C2 Backend conforms | Unit, integration, concurrency (where applicable), e2e, negative-authorization tests pass; `oasdiff` shows zero diff to contract |
| C3 Slice integrated | Both clients work against the real backend; UI verified with `flutter-ui-verify`; no mock-only behavior remains |

A contract change after C1 requires a new contract PR and re-review by consumers; backend cannot "just change the DTO".

## 4. Contract versioning within a slice

- Draft operations may be tagged `x-status: draft` in the spec; mocks serve them, CI forbids shipping them to production builds.
- Once released (in a store build or production dashboard), an operation is under the compatibility rules in [07](07-api-contract-strategy.md) §7.

## 5. Mock strategy

- Prism serves the merged spec (`docker compose --profile mock up`).
- Mobile and dashboard keep a `MockApi` flavor only through the mock server — no hand-written fake backends inside the apps.
- Unit tests use repository fakes; integration tests use the mock or real backend.

## 6. Merge and review strategy

| Rule | Detail |
|---|---|
| PR size | One slice layer per PR; reviewable in under an hour |
| Order | contracts → shared packages → backend and clients (in any order after contract) |
| Required reviewers | Contract PR: one per consuming stream. Security-sensitive backend PR (auth, permissions, capacity, booking, attendance, financial): two reviewers, one with security focus |
| Merge method | Squash merge; Conventional Commits titles (already used in history) |
| Rebase | Feature branches rebase on `main` daily during active slices |
| Conflicts | If two streams need the same file, the platform owner splits the change or sequences it |

## 7. CI requirements by stream

| Stream | Required checks |
|---|---|
| Contracts | Spectral lint, `oasdiff breaking` vs `main`, examples validate against schemas, error-code registry ↔ ARB keys parity |
| Backend | format, lint (incl. module boundary rule), typecheck, unit, integration + concurrency against PostgreSQL service container, e2e (Supertest), `prisma migrate diff`, generated spec == contract, `npm audit` (policy) |
| Mobile / Dashboard | `melos` analyze + test, l10n completeness (4 locales, Saudi key independence), emoji and directional-API checks, generated client up to date, build (APK/web) on `main` |
| All | Secret scanning, CI on PRs targeting any branch (fixes G-21) |

## 8. Testing responsibilities

| Concern | Owner |
|---|---|
| Domain rules, concurrency, authorization, idempotency | S2 |
| Contract conformance | S1 defines, S2 enforces |
| Client error/state handling for every documented error code | S3/S4 |
| UI verification matrix | S3/S4 with `flutter-ui-reviewer` |
| End-to-end slice demo | All, at C3 |
| Design-system component tests | Platform owner |

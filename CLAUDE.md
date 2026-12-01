# Fusha — Project Instructions

Fusha (فُسحة) is an **experiences, activities, discovery and booking marketplace with community features**. It launches in Palestine and expands to more markets. It is **not** an LMS or a course/school management system.

## Approved stack (do not reopen)

- Backend: TypeScript, NestJS modular monolith, REST under `/api/v1`, PostgreSQL, Prisma, OpenAPI, Docker, Jest + Supertest. No microservices. Workspace: `backend/` (one npm project, one process: `backend/apps/server` mounts the Customer API at `/api/v1/customer` and the Management API at `/api/v1/management`, over shared code in `backend/packages`; ADR-0006). See `docs/adr/0001-nestjs-postgresql-platform.md`.
- Authentication and authorization are managed by the backend (`docs/adr/0004-authentication-token-storage.md`). API errors use RFC 9457 Problem Details with a stable `code`, and there is no success envelope (`docs/adr/0005-api-error-and-response-conventions.md`).
- Firebase is used **only** for Firebase Cloud Messaging. Never use it for auth, database, storage, functions or business logic.
- Clients are two separate applications:
  - **Customer Mobile** (`frontend/apps/customer_app`; Dart package name `customer_mobile`).
  - **Management Dashboard** web application (`frontend/apps/management_dashboard`). It delivers two **independent** dashboards, the **Provider Dashboard** and the **Platform Admin Dashboard**. They have separate routes, shells, permissions and responsibilities, and are never one combined dashboard (`docs/adr/0002-dashboard-application-structure.md`).
- Flutter conventions: Clean Architecture, feature-first, BLoC/Cubit, go_router, get_it, shared `design_system`.

## Repository map

The repository holds two self-contained projects, `backend/` and `frontend/`, so each can later move to its own repository. Run backend commands from `backend/` and Flutter commands from `frontend/`.

Existing:
- `backend/` (NestJS modular monolith, one npm project):
  - `apps/server`: the single entry point (`main.ts`, `ServerModule`, route tree in `api-surfaces.ts`).
  - `apps/customer_api` (Customer Mobile, `/api/v1/customer`) and `apps/management_api` (Management Dashboard, `/api/v1/management`, with separate `provider` and `platform_admin` route modules): API surface modules. They never import each other (ESLint-enforced).
  - `packages/shared` (config, kernel, http, auth, persistence incl. the Prisma service, outbox and its in-process dispatcher, SMTP email, health, the shared HTTP platform and bootstrap); `packages/modules` (business modules: `identity` (authentication, platform roles, account administration), `providers` (organizations, memberships, branches, provider applications), `audit`; ADR-0007).
  - `prisma/` (schema and committed migrations), `tests/` (unit, e2e, integration), `contracts/` (OpenAPI `customer.yaml` and `management.yaml` with shared parts in `shared/`, error-code registry), `docker/compose.yaml` (local PostgreSQL and Mailpit), `postman/` (Postman collection generated from the contract by `tools/postman`), `constraints/TOOLCHAIN.md` (pinned toolchain).
  - `legacy/functions` (legacy Firebase-first scaffold; do not extend).
- `frontend/` (Flutter pub workspace; Melos config lives in `frontend/pubspec.yaml`):
  - `apps/customer_app`, `apps/management_dashboard`
  - `packages/app_core` (Result, Failure), `design_system`, `shared_services` (REST `ApiClient`, theme and locale preference cubits), `shared_models`, `shared_widgets`. There is no Firebase package yet: FCM is added when the notifications domain is scheduled, and Firebase Auth, Firestore and Storage are never used
  - `frontend/DESIGN.md` (design-system contract)
- `docs/product`, `docs/backend` (authoritative product and domain rules); `docs/adr` (decisions that supersede parts of them); `docs/phase-0` (migration blueprint and decision register). Historical reports there use pre-restructure paths; see the mapping in `README.md`.

Planned, not yet created: a generated Dart API client (now unblocked by the frozen Management auth contract), client session/token storage, business modules other than `identity`, `providers` and `audit`. Check that a path exists before referring to it.

## Non-negotiable rules

1. Booking, capacity, authentication and authorization are **server-authoritative**. Clients never compute or set booking status, capacity, roles or permissions.
2. Preserve all approved domain rules: `docs/backend/DATA_MODEL.md`, `docs/backend/OPEN_DECISIONS.md` (accepted principles and §16), and `docs/backend/BACKEND_ARCHITECTURE.md` §4 and §8–§11. Do not simplify or redesign booking, capacity, reservation, attendance, check-in or NoShow rules.
3. Identity safeguards (`docs/adr/0003-identity-authorization-safeguards.md`):
   - Platform roles, provider membership and account status are separate.
   - Account states are Active, Suspended and Disabled.
   - Protect the last Super Admin.
   - Separation of duties; delegation authority ceiling; independent prior approval for sensitive grants.
   - A Disabled account is reactivated only explicitly.
   - Profile completion and onboarding are separate.
   - Nobody grants themselves authority.
4. Do not invent rules to fill gaps. If a task needs an open decision (`docs/phase-0/16-open-decisions-register.md`), isolate it and continue with independent work. Open examples: the MFA factor (AUTH-08), ownership transfer (AUTH-04), customer sign-in methods (A6).
5. Contract first: an endpoint is implemented or consumed only after its OpenAPI definition is in `backend/contracts/openapi/v1`.
6. No hard-coded user-facing strings. Arabic and English exist today. Target locales also include Saudi Arabic and Hebrew; add a locale only with its own properly authored translations, and never derive one dialect from another. RTL for Arabic and Hebrew.
7. Flutter UI work follows the `flutter-modern-ui` workflow, extends the existing design system, and updates `frontend/DESIGN.md`.
8. **No emoji anywhere in the application UI.**
9. No speculative abstractions, packages or infrastructure (for example, no Redis without a demonstrated requirement).
10. Never commit secrets. Do not commit, push, merge or delete branches unless asked.

## Labels in documents

[APPROVED], [DIRECTIVE], [FACT], [REC], [OPEN], [FUTURE]. Never treat a recommendation as approved. If a change would contradict an approved decision, stop and record the conflict.

## Working method

- Read the matching file in `.claude/rules/` and the cited source section before editing.
- Plan non-trivial changes. Keep changes scoped to one stream (`docs/phase-0/12-parallel-development-plan.md`).
- A task is done when its checks have actually run and passed. For UI, rendered screens must also be verified. Report anything unverified.

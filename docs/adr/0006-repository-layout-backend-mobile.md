# ADR-0006 — Repository layout: separate `backend/` and `mobile/` projects

**Status:** Accepted (owner directive, 2026-11-29)
**Supersedes:** ADR-0001 Decision 5 (workspace path `backend/api`) and the paths in P0-OD-01. No domain, product, security or architecture rule is changed.

## Context

After Phase 1 the repository mixed two toolchains at the root: the Flutter pub workspace (`apps/`, `packages/`, `pubspec.yaml`, `tool/`, `DESIGN.md`) and the backend (`backend/api`, `backend/functions`, `contracts/`, `docker/`). The owner directed, before Phase 2, a layout in which the backend and the Flutter clients are each a self-contained project that can later be extracted into its own repository without structural changes. The owner also directed that the backend expose explicit Customer and Management API entry points instead of a generic `api` application.

## Decision

1. Two projects at the root, each self-contained:
   - `backend/`: one npm project (one `package.json` and lockfile).
   - `mobile/`: the Flutter pub workspace. Melos configuration stays in `mobile/pubspec.yaml` (Melos 7+ reads it from there; there is no `melos.yaml`).
   `.claude/`, `.github/`, `docs/` and the root `README.md` remain repository-wide.
2. The backend stays **one modular monolith**. It has two HTTP entry points over the same code:
   - `backend/apps/customer_api`: root module and `main.ts` for Customer Mobile.
   - `backend/apps/management_api`: root module and `main.ts` for the Management Dashboard (Provider Dashboard and Platform Admin Dashboard, ADR-0002).
   Both import the shared platform (`backend/packages/shared`). Business modules go in `backend/packages/modules`, are shared, and are never duplicated per app. The apps never import each other, and packages never import an app; ESLint enforces both. This follows the Phase 0 recommendation of one codebase with process roles selected by entry point (`docs/phase-0/04-target-backend-architecture.md`). It is not a microservice split: there is one schema, one Prisma client per process, and one database.
3. The authentication guard, Problem Details, validation, request correlation and CORS are identical in both apps, because both use the same platform module and bootstrap. The e2e suite runs the foundation tests against each app.
4. Backend-owned artefacts move under `backend/`: `contracts/` (OpenAPI and error registry; the backend is the contract owner and clients consume it), `docker/compose.yaml`, `prisma/`, `tests/`, and `constraints/TOOLCHAIN.md`.
5. The legacy Firebase-first scaffold moves unchanged to `backend/legacy/functions`. ADR-0001 still applies: it must not be extended, and its retirement remains P0-OD-02.
6. Prisma is pinned to the range `^6.4.1` for `prisma`, `@prisma/client` and `@prisma/adapter-pg` (owner directive; resolves to 6.19.x). PostgreSQL remains the only database provider. The Prisma client remains one instance per application process, owned by the Nest container (`PersistenceModule`), with no module-level or `globalThis` instance.

## Consequences

- All commands run from the project directory (`backend/` or `mobile/`). The CI workflows use these working directories and path filters.
- Historical Phase 0 and Phase 1 reports keep their original paths. The root `README.md` maps old paths to new ones.
- The Prisma 6 configuration differs from Prisma 7. The connection URL is in the schema `datasource` block, and `prisma.config.ts` sets only the schema and migrations paths. Prisma 6 also loads a native query engine at runtime.

## Still open

- **Contract audience partition.** Every non-draft operation today is shared: the health probes are served by both apps, and the draft auth operations are used by both clients. The contract test therefore checks that the union of both apps equals the non-draft contract and that neither app implements a draft. Decide how an operation is assigned to the Customer or Management API (a separate document per API, or a per-operation marker) before the first audience-specific operation is frozen.
- Deployment topology for the two processes (ports, images). No Dockerfile exists yet. Locally, each process reads `PORT`.

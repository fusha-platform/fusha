# ADR-0006 — Repository layout, API surfaces and backend deployment unit

**Status:** Accepted (owner directives, 2026-11-29; amended the same day with the API-surface and deployment decisions and the `deepmerge-ts` security resolution; amended 2026-11-30 by owner directive: the Flutter project `mobile/` is renamed `frontend/` and `apps/customer_mobile` is renamed `apps/customer_app`, keeping the Dart package name `customer_mobile`. The file name of this ADR is kept so existing links stay valid.)
**Supersedes:** ADR-0001 Decision 5 (workspace path `backend/api`) and the paths in P0-OD-01. No domain, product or security rule is changed.

## Context

After Phase 1 the repository mixed two toolchains at the root. The owner directed, before Phase 2, a layout in which the backend and the Flutter clients are each a self-contained project that can later be extracted into its own repository. The first version of this ADR left two questions open: how operations are split between the Customer and Management APIs, and the deployment topology. The owner then decided both, and also decided how to resolve the `deepmerge-ts` audit finding introduced by the Prisma 6 range.

## Decision

### 1. Two projects

- `backend/`: one npm project (one `package.json` and lockfile).
- `frontend/` (named `mobile/` until 2026-11-30): the Flutter pub workspace, with the apps `apps/customer_app` (Customer Mobile) and `apps/management_dashboard`. Melos configuration stays in `frontend/pubspec.yaml` (Melos 7+ reads it from there; there is no `melos.yaml`).
- `.claude/`, `.github/`, `docs/` and the root `README.md` remain repository-wide.
- Backend-owned artefacts live under `backend/`: `contracts/`, `docker/compose.yaml`, `prisma/`, `tests/`, `constraints/TOOLCHAIN.md`. The legacy Firebase-first scaffold is at `backend/legacy/functions`, unchanged and not extended. Its retirement remains P0-OD-02.

### 2. One modular monolith, one deployment unit, one process

- The backend is **one NestJS application in one process**, with entry point `backend/apps/server/src/main.ts` and root module `ServerModule`. It is the single deployment unit.
- `ServerModule` mounts the shared platform once (`backend/packages/shared`: validated configuration, persistence, health probes, global fail-closed authentication guard, Problem Details, request correlation). It also mounts both API surfaces.
- PostgreSQL is the shared database. There is one Prisma client per process, owned by the Nest container.
- Separate processes or independently deployable services may be introduced later, but only when real operational or scaling requirements justify them. No microservices.

### 3. Two logically separate API surfaces

The surfaces are separate NestJS modules inside the server application:

| Surface | Module | Route prefix | Client | Contract |
|---|---|---|---|---|
| Customer API | `apps/customer_api` (`CustomerApiModule`) | `/api/v1/customer/...` | Customer Mobile | `contracts/openapi/v1/customer.yaml` |
| Management API | `apps/management_api` (`ManagementApiModule`) | `/api/v1/management/...` | Management Dashboard | `contracts/openapi/v1/management.yaml` |

Within the Management API, the Provider Dashboard and the Platform Admin Dashboard (ADR-0002) have separate route modules and authorization boundaries:

| Dashboard | Module | Route prefix | Authorization dimension |
|---|---|---|---|
| Provider Dashboard | `ProviderApiModule` | `/api/v1/management/providers/...` | Provider membership role + granular permission, with the provider context resolved on the server |
| Platform Admin Dashboard | `PlatformAdminApiModule` | `/api/v1/management/admin/...` | Platform role + granular permission, under the ADR-0003 safeguards |

Routes shared by both dashboards, such as the session, sit directly under `/api/v1/management`. The `providers` and `admin` area segments are approved by the owner (2026-11-29, following `docs/phase-0/07-api-contract-strategy.md`). The provider-context path below `providers/` is not decided: it depends on the Organization mapping (A3), and nothing here assumes or fixes that mapping.

Rules:
- The route tree is declared once, in `apps/server/src/api-surfaces.ts` (`RouterModule`).
- Surfaces contain only presentation wiring: controllers, DTOs, and surface-specific authentication and authorization requirements. Domain, application, infrastructure and persistence code lives in `backend/packages/modules` and is shared, never duplicated per surface.
- The surfaces never import each other, the Provider and Platform Admin route modules never import each other, and shared packages never import an app. ESLint `no-restricted-imports` enforces all three.
- Authentication is global and fail-closed for every surface. Surface-specific requirements, such as MFA for platform administration, attach to the surface's own modules when the identity slice is implemented. The permission catalogue (AUTH-02) and the customer sign-in methods (A6) are open.

### 4. Two OpenAPI documents

- `customer.yaml` and `management.yaml` are each complete and independently readable.
- Shared components (schemas, responses, headers, security scheme) and shared path items (health probes, draft auth operations) are defined once in `contracts/openapi/v1/shared/` and referenced with `$ref`. Shared models are not duplicated.
- The health probes are process-level. They sit outside `/api/v1` and appear in both documents.
- The backend generates one document per surface: Swagger UI at `/api/docs/customer` and `/api/docs/management` (never in production).
- The e2e contract test checks, per surface, that the implemented operations equal the non-draft contract operations with matching operationIds, that no draft is implemented, and that every product path uses the surface prefix. It also checks that the process serves no route outside the two surfaces and the health probes.
- The draft authentication operations exist in both documents under each prefix. They are placeholders, not an approval of any authentication method or requirement for either surface. Per-surface sign-in methods and MFA remain deferred to A6 and AUTH-08 and are decided when the authentication contract is frozen.

### 5. Prisma and the `deepmerge-ts` security resolution

Prisma is pinned to the range `^6.4.1` for `prisma`, `@prisma/client` and `@prisma/adapter-pg` (owner directive; resolves to 6.19.3). PostgreSQL remains the only provider.

**Finding:** GHSA-ggr8-5vv4-36mx (high). `deepmerge-ts` < 8.0.0 suffers stack exhaustion when merging recursive object graphs. The first patched version is 8.0.0.

**Dependency path and versions:** `@prisma/client` 6.19.3 → `prisma` 6.19.3 (optional peer, and a dev dependency) → `@prisma/config` 6.19.3, which pins `deepmerge-ts` **7.1.5** exactly.

**Upstream fix:** none for Prisma 6. The last 6.x release is 6.19.3 (2026-04-01), and the fix came on 2026-08-16. Prisma 7.10.1 uses `deepmerge-ts` 8.0.2, but moving there would be a major-version change, which was ruled out.

**Exposure:**
- The only use is in the Prisma CLI config loader (`loadConfigTsOrJs`), which passes `deepmerge` to c12 as its `merger` for `prisma.config.ts`. The input is our own trusted, non-recursive configuration.
- The running API never loads it.
- It is installed in production trees (`npm ci --omit=dev`) because `prisma` is an optional peer of `@prisma/client`, and it would run during CLI commands such as `prisma migrate deploy`.

**Resolution (owner decision A):** a scoped npm override, `"overrides": { "@prisma/config": { "deepmerge-ts": "8.0.2" } }`, pinned exactly. It is outside the version `@prisma/config` 6.19.3 declares, so it was verified before adoption:

- The 8.0 breaking changes do not reach Prisma's usage:
  - Maps are now merged deeply; the config has no Maps.
  - Two types were renamed; Prisma uses neither.
  - `deepmergeInto` no longer mutates its input; Prisma does not call it.
- Prisma's own `loadConfigFromFile` returns identical results with 7.1.5 and 8.0.2: no error, the same schema path and the same migrations path.
- With the override, these all pass: `prisma validate`, `prisma generate`, `prisma migrate status`, lint, typecheck, Jest unit and e2e, contract lint, build, and the integration tests against PostgreSQL 18.6.
- `npm audit` no longer reports `deepmerge-ts`.

**Remove the override when** Prisma is upgraded to a version whose `@prisma/config` depends on `deepmerge-ts` ≥ 8.0.0, or when the override stops resolving cleanly. Re-run the verification above on any Prisma change while it is in place. Details: `backend/constraints/TOOLCHAIN.md`.

**Not addressed here (owner decision):** GHSA-7589-6fvf-x4pw (`effect` ≤ 3.22.0, ReDoS), also through `@prisma/config` and also present with Prisma 7.10.1. It stays as it is on `main`, with no override, and remains visible in `npm audit`.

## Consequences

- All commands run from the project directory (`backend/` or `frontend/`). The CI workflows use these working directories and path filters.
- Customer Mobile calls `/api/v1/customer/...` and the Management Dashboard calls `/api/v1/management/...`. Both clients' shared `ApiConfig` still targets `/api/v1`; the surface segment belongs to each client's repositories once the first operation is consumed.
- Historical Phase 0 and Phase 1 reports keep their original paths. The root `README.md` maps old paths to new ones.
- The Prisma 6 configuration differs from Prisma 7: the connection URL is in the schema `datasource` block, and Prisma 6 loads a native query engine at runtime.

## Still open

- Provider-context path shape below `/api/v1/management/providers/` (A3).
- Per-surface authentication methods and requirements, including MFA (A6, AUTH-08), when the authentication contract is frozen.
- Production image and runtime topology (no Dockerfile yet). Separate processes or services only when justified by real requirements.

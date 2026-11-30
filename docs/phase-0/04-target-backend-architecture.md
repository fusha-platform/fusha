# 04 — Target Backend Architecture Blueprint

**Related:** [05 Database & Domain](05-database-domain-mapping.md) · [07 API Contracts](07-api-contract-strategy.md) · [13 Environment](13-dev-environment-tooling.md) · [16 Open Decisions](16-open-decisions-register.md)

**Stack [DIRECTIVE]:** TypeScript, NestJS, modular monolith, REST (`/api/v1`), PostgreSQL, Prisma, OpenAPI/Swagger, backend-managed authentication and RBAC+permissions, FCM for push only, S3-compatible object storage, Docker, Jest/Supertest (subject to compatibility verification). No microservices.

**Preserved [APPROVED]:** module ownership (`BACKEND_ARCHITECTURE.md` §4), layer rules (§3.1), guardrails (§23, re-worded for the new platform), all CAP/BKG/ATT/PROV/AUTH principles (`OPEN_DECISIONS.md`).

---

## 1. Shape of the system

```mermaid
flowchart TB
  subgraph Clients
    M[Customer Mobile - Flutter]
    D[Management Dashboard - Flutter Web]
  end
  subgraph Backend["NestJS modular monolith (one codebase, one image)"]
    API[api process: HTTP /api/v1]
    WRK[worker process: outbox dispatcher + scheduled jobs]
  end
  PG[(PostgreSQL)]
  S3[(S3-compatible storage)]
  FCM[[Firebase Cloud Messaging]]
  M -- REST + JWT --> API
  D -- REST + JWT --> API
  API --> PG
  WRK --> PG
  API -- presigned URLs --> S3
  M -. upload/download via presigned URL .-> S3
  D -. upload/download via presigned URL .-> S3
  WRK --> FCM
  WRK --> S3
```

**[REC]** One codebase and one container image with two process roles selected by entry point (`main.ts` for HTTP, `worker.ts` for background work). Both load the same modules; the worker does not mount HTTP controllers. This keeps a single deployable artifact (monolith) while isolating latency-sensitive HTTP traffic from batch work.

## 2. Repository placement

**[REC]** New independent Node workspace at `backend/api/` (sibling of the existing `backend/functions/`, which stays untouched until retired by `P0-OD-02`).

```text
backend/api/
├── src/
│   ├── main.ts                 HTTP entry
│   ├── worker.ts               worker entry
│   ├── app.module.ts
│   ├── config/                 typed, validated env config
│   ├── shared/
│   │   ├── kernel/             Result, ApplicationError, Clock, IdGenerator (ported from backend/functions)
│   │   ├── http/               problem-details filter, request-id, locale, pagination, idempotency interceptor
│   │   ├── auth/               JWT guard, current-actor decorator, policy guard framework
│   │   ├── persistence/        PrismaService, transaction runner (unit of work)
│   │   ├── outbox/             outbox writer + dispatcher
│   │   ├── storage/            ObjectStorage port + S3 adapter
│   │   └── observability/      logger, metrics, tracing
│   └── modules/<module>/       see §3
├── prisma/
│   ├── schema/                 multi-file schema (one file per module) — see 05 §3
│   └── migrations/
├── test/                       e2e (Supertest) and integration (real PostgreSQL)
├── Dockerfile
└── package.json                independent lockfile
```

Alternative placements (`apps/api`, repo root) are recorded in `P0-OD-01`.

## 3. Module boundaries

Module names are kept identical to the approved list so ownership statements in `BACKEND_ARCHITECTURE.md` §4.2 remain valid.

| Module | Owns (write authority) | MVP priority [APPROVED BMS-R02] |
|---|---|---|
| `identity` | Users, credentials, sessions, refresh tokens, MFA factors, platform roles, account status, profile | P0 |
| `providers` | Organization/provider entities (approved Organization concept; mapping to Business, Organizer, Branch is open — A3), memberships, ProviderApplication, provider documents metadata | P0 |
| `catalog` | Activity, ActivityVersion, categories, activity media metadata, translations | P0 |
| `publishing` | Provider review, ActivityReview, approval/publish/suspend transitions, public projections | P0 |
| `scheduling` | ActivitySchedule, schedule status, capacity limit and counters (under booking transactions) | P0 |
| `bookings` | Booking, BookingParticipant (creation), CapacityReservation, cancellation, expiration | P0 |
| `tickets` | Ticket, verification tokens, ticket lifecycle and expiry | P0 |
| `attendance` | CheckIn, participant attendance transitions, GroupCheckInOperation, finalization | P0 |
| `discovery` | Public read models, search, filtering, favorites/wishlists | P0 (minimum) |
| `notifications` | Notification records, device tokens, delivery attempts, FCM adapter | P1 for channels; Outbox is foundational |
| `administration` | Platform-level admin use cases (orchestrates other modules' public application services) | P0 (minimum) |
| `audit` | AuditLog | P0 |
| `engagement` | Reviews, Q&A, community, coupons (future) | P2 |

**[REC]** Two platform-level capabilities are infrastructure, not business modules: `shared/outbox` and `shared/storage`. They own no business rules.

### 3.1 Internal module layout

```text
modules/bookings/
├── domain/            entities, value objects, policies, repository ports (no NestJS, no Prisma imports)
├── application/       commands, queries, use cases, ports; transaction boundaries declared here
├── infrastructure/    Prisma repositories, mappers, adapters
├── presentation/      controllers, request/response DTOs (class-validator / OpenAPI decorators)
├── bookings.module.ts
└── index.ts           public application API exported to other modules (the only importable surface)
```

Create layers only when the module has real content (`BACKEND_ARCHITECTURE.md` §19.1 [APPROVED]).

### 3.2 Dependency rules

```mermaid
flowchart LR
  presentation --> application --> domain
  infrastructure --> application
  infrastructure --> domain
```

- Domain imports nothing from NestJS, Prisma, HTTP or AWS SDKs.
- A module imports another module **only** through its `index.ts` (application services, query interfaces, event types).
- No module touches another module's Prisma models. Enforced by a lint rule (`eslint-plugin-boundaries` or `dependency-cruiser`, `P0-OD-15`) plus a CI check.
- Cross-module asynchronous collaboration uses Outbox events.

### 3.3 Module collaboration map (MVP)

```mermaid
flowchart LR
  identity --> audit
  providers --> identity
  providers --> audit
  catalog --> providers
  publishing --> catalog
  publishing --> providers
  publishing --> audit
  scheduling --> catalog
  bookings --> scheduling
  bookings --> publishing
  bookings --> identity
  bookings --> audit
  tickets --> bookings
  attendance --> tickets
  attendance --> bookings
  attendance --> providers
  attendance --> audit
  discovery -. read models / events .-> publishing
  notifications -. events .-> bookings
  administration --> providers
  administration --> publishing
  administration --> identity
```

Arrows mean "calls the public application interface of". Dotted arrows are event/read-model only. The graph must stay acyclic. `bookings` coordinating `scheduling` counters inside one transaction is the approved exception (`BACKEND_ARCHITECTURE.md` §4.4: "`bookings` remains responsible for the Booking lifecycle and its capacity reservation transaction"); it uses a `scheduling` application port that accepts the caller's transaction context.

## 4. Request pipeline

```mermaid
sequenceDiagram
  participant C as Client
  participant MW as Middleware (request-id, locale, rate limit)
  participant G as Guards (JWT, account status, policy)
  participant P as Pipes (validation, strict unknown-field rejection)
  participant CT as Controller
  participant UC as Use case
  participant DB as PostgreSQL
  C->>MW: HTTP /api/v1/...
  MW->>G: request + correlation id + resolved locale
  G->>G: verify access token, load actor, check account status
  G->>G: resolve resource scope server-side, evaluate permission
  G->>P: authorized request
  P->>CT: validated DTO
  CT->>UC: application command (no HTTP types)
  UC->>DB: transaction (business rows + idempotency + outbox + audit)
  UC-->>CT: Result
  CT-->>C: response DTO or problem+json
```

Thin controllers [APPROVED guardrail 3]. Use cases receive plain command objects (`API-R01`: transport must not leak into use cases).

## 5. Authentication and session strategy

**[DIRECTIVE]** Backend-managed. Initial methods: Email + Password, Google Sign-In. Phone OTP deferred. MFA required for sensitive/high-privilege accounts.

**[REC]**

| Concern | Recommendation |
|---|---|
| Password storage | Argon2id with per-hash salt; parameters tuned at Phase 1 and recorded |
| Access token | Short-lived signed JWT (asymmetric, e.g. EdDSA or ES256; key rotation via `kid`), lifetime minutes-scale (`P0-OD-05`) |
| Access token claims | `sub` (user id), `sid` (session id), `amr` (methods incl. `mfa`), `auth_time`, `authz_ver`; **no** permission lists, memberships or roles as authority (AUTH principle 9 [APPROVED]: claims are hints) |
| Refresh token | Opaque random token, stored hashed, bound to a `session` row, **rotated on every use**, reuse detection revokes the whole session family |
| Revocation | Session revoke on logout, password change, account suspension/disable, role change; `authz_ver` bump on user forces re-evaluation; high-impact operations always re-read authoritative state |
| Google Sign-In | Client obtains a Google ID token; backend verifies signature, audience and `email_verified`, then signs in or links. **No automatic account merge** by email (preserves the unmerged branch's rule: linking is explicit) |
| Email verification, password reset | Single-use hashed tokens with expiry; email delivery through an outbox-driven mail adapter (provider `P0-OD-16`) |
| MFA | TOTP first (`P0-OD-06`); enrollment mandatory for Admin/Super Admin before privileged access [APPROVED AUTH principle 8]; step-up freshness via `auth_time`/`amr` for sensitive operations; recovery codes hashed |
| Mobile token storage | Refresh token in platform secure storage (Keychain/Keystore) |
| Web token storage | Access token in memory; refresh token in `HttpOnly; Secure; SameSite` cookie scoped to the refresh path, with CSRF protection (`P0-OD-07`) |
| Account states [APPROVED] | `Active`, `Suspended`, `Disabled`; non-Active blocks protected operations across all contexts; `Disabled` requires explicit authorized reactivation [APPROVED, ADR-0003] |
| Profile vs onboarding [APPROVED, ADR-0003] | Profile completion (user fields) and provider onboarding (ProviderApplication) are separate state machines |
| Brute-force protection | Per-account and per-IP throttling with progressive delay; generic error messages |

```mermaid
sequenceDiagram
  participant App
  participant API
  participant DB
  App->>API: POST /api/v1/auth/sign-in (email, password)
  API->>DB: load credential, verify Argon2id, check account status
  API->>DB: create session + hashed refresh token (+ audit, outbox)
  API-->>App: accessToken (short), refreshToken (or cookie), mfaRequired?
  App->>API: request with Authorization: Bearer
  API-->>App: 401 token_expired
  App->>API: POST /api/v1/auth/refresh (refresh token)
  API->>DB: verify hash, check not reused, rotate
  API-->>App: new accessToken + new refreshToken
```

## 6. Authorization and permission enforcement

Preserves AUTH principles 1–11 [APPROVED] and the safeguards recorded in ADR-0003 [APPROVED].

| Layer | Mechanism [REC] |
|---|---|
| Authentication guard | Verifies JWT, loads `Actor` (user id, session, account status, platform roles from DB or short cache invalidated by `authz_ver`) |
| Context | Provider context comes from the route as a **hint**; never a grant (AUTH-11). Route shape provisional until the Organization mapping (A3) is decided |
| Resource scope resolution | Each protected route declares a resolver that loads the **actual** resource and its owning provider from the database (`API-R03`: client IDs are untrusted references) |
| Policy evaluation | `PolicyService.can(actor, permission, scope)` checks: account Active → (platform role permission) **or** (active membership in the resolved provider, permission within membership grant and role ceiling, provider state) → resource state rules |
| Declaration | `@RequirePermission('<id>')` decorator + resolver on each route; routes without a declaration fail closed (CI test enumerates routes) |
| Platform vs provider | Separate permission namespaces; provider membership never yields platform permission [APPROVED] |
| High-impact actions | Re-read authoritative state, require fresh MFA, enforce **separation of duties** (the approver is not the requester), **independent prior approval** for sensitive grants/scope expansion, **delegation ceiling** (a grantor cannot grant beyond their own effective authority), **last Super Admin protection** [APPROVED, ADR-0003; operational workflows open under AUTH-02/06/07/08] — implemented as domain policies in `identity`/`providers`, never in controllers |
| Audit | Every authorization-sensitive mutation writes an AuditLog row in the same transaction |

The permission **catalogue** (identifiers, defaults per role/type) remains `AUTH-02` [OPEN]. Phase 1 may build the mechanism with a test-only catalogue; no production permission identifiers are invented (BMS-R07 [APPROVED]).

## 7. REST, OpenAPI and errors

Specified in [07](07-api-contract-strategy.md). Summary: `/api/v1`, resource-oriented paths, action sub-resources for state transitions, `Idempotency-Key` header for commands, RFC 9457 problem details with stable `code` (recommended, `P0-OD-08`), opaque cursor pagination, `Accept-Language`.

## 8. File upload and storage

**[REC]** S3-compatible object storage (MinIO locally; provider `P0-OD-17`).

```mermaid
sequenceDiagram
  participant App
  participant API
  participant S3
  participant W as Worker
  App->>API: POST /api/v1/uploads (purpose, contentType, size)
  API->>API: authorize purpose + owner scope, check limits
  API-->>App: presigned PUT to quarantine key + uploadId
  App->>S3: PUT object
  App->>API: POST /api/v1/uploads/{uploadId}/complete
  API->>API: record pending FileObject, write outbox event
  W->>S3: read object, verify magic bytes/size, scan (policy)
  W->>S3: copy to public-media or private-documents, delete quarantine
  W->>API: mark FileObject Available (or Rejected)
```

- Two classes [APPROVED DATA-R07]: public marketplace media and private documents. Separate buckets or prefixes with different policies.
- Private files are never public; access through short-lived presigned GET issued after authorization per request.
- Re-uploaded verification evidence creates a new version; history is preserved [APPROVED PROV principle 6].
- Exact buckets, prefixes, limits and scanning remain `DATA-05` [OPEN, transformed].

## 9. Background jobs, outbox and workers

> **Reconciled 2026-11-30 (R-06, `docs/phase-0/16-open-decisions-register.md` §6.2):** ADR-0006 approved one process. The `api` + `worker` split described in this document is superseded. The outbox dispatcher runs in-process with PostgreSQL `SKIP LOCKED` (implemented: `backend/packages/shared/src/outbox`). There is no second process and no Redis (P0-OD-04).

**[APPROVED]** Durable Outbox from the beginning; workers restartable and observable; delivery failure never reverses a committed business operation; no external side effects inside transactions.

**[REC]** PostgreSQL-only, no Redis/broker in the MVP.

| Component | Design |
|---|---|
| `outbox_events` table | `id` (UUIDv7, unique event identity), `type`, `aggregate_type`, `aggregate_id`, `payload` (jsonb, no secrets), `occurred_at`, `available_at`, `status` (`Pending`/`Processing`/`Done`/`Failed`/`DeadLettered`), `attempts`, `last_error_code`, `correlation_id` |
| Writing | Same database transaction as the business change (via the transaction runner) |
| Dispatching | Worker claims batches with `SELECT … FOR UPDATE SKIP LOCKED`, invokes registered handlers, exponential backoff, dead-letter after a configured number of attempts |
| Consumer idempotency | `processed_events(consumer, event_id)` unique; handler effect and marker in one transaction where the effect is local |
| Scheduled jobs | `@nestjs/schedule` in the worker; each job takes a PostgreSQL advisory lock so overlapping instances do not double-run, while correctness still relies on row-level transactional checks [APPROVED §14.1] |
| Initial jobs | Hold expiration, ticket expiry, attendance finalization, outbox dispatch, cleanup of expired idempotency/refresh records |
| Observability | Metrics: outbox lag, oldest pending age, dead-letter count, job duration, failures [APPROVED API-R10: outbox delay is a health signal] |

Upgrade path [FUTURE]: if throughput requires, introduce a broker behind the same outbox dispatcher without changing producers.

## 10. Transactions, concurrency and idempotency

| Concern | Recommendation |
|---|---|
| Unit of work | Application-layer `TransactionRunner.run(fn)` wrapping Prisma interactive transactions; repositories accept a transaction context; domain stays unaware of Prisma (`BACKEND_ARCHITECTURE.md` §7.3 [APPROVED]) |
| Isolation | `READ COMMITTED` + explicit row locks (`SELECT … FOR UPDATE`) on the contended aggregate (schedule row for capacity; booking row for check-in vs finalization); retry on serialization/deadlock errors with bounded attempts |
| Last line of defense | Database `CHECK` constraints on counters (non-negative; `confirmed + held <= capacity` when capacity is finite) and unique constraints for exactly-once records |
| Client idempotency | `Idempotency-Key` header; `idempotency_records` unique on `(actor_id, operation, key_hash)`; normalized request hash; committed in the same transaction as the business result [APPROVED §10.4 rules] |
| Worker idempotency | Event identity + `processed_events`; separate from client keys [APPROVED API-R06] |
| Time | Server clock only (`Clock` port), `now()` from the database inside capacity/attendance transactions to avoid app-server skew |

Domain-specific mappings (capacity, holds, check-in, finalization) are in [05](05-database-domain-mapping.md) §6–§7.

## 11. Observability and audit

| Signal | Recommendation |
|---|---|
| Logs | Structured JSON (pino), correlation id per request propagated into use cases, outbox events and worker executions; redaction of tokens, passwords, QR secrets, personal data [APPROVED API-R10] |
| Metrics / traces | OpenTelemetry SDK; exporter chosen at deployment (`P0-OD-18`) |
| Health | `/health/live`, `/health/ready` (DB, storage reachability) — not under `/api/v1` |
| Audit | `audit_logs` written transactionally by the owning use case; append-only (no update/delete grants for the app role); actor may be a user or a named system actor (`ATT-07` [OPEN] resolved as `actor_type` + `actor_id`, recommendation) |

## 12. Security boundaries

- No client has database or storage credentials; all access goes through the API (replaces Firestore Rules; default deny is preserved by construction).
- The application database role has least privilege; migrations run under a separate role.
- Strict input validation with unknown-field rejection on commands [APPROVED API-R05 recommendation].
- Output DTOs are explicit allowlists (prevents leaking private fields, replaces "public projection because Rules cannot redact fields").
- CORS restricted to known dashboard origins; security headers (helmet); body size limits; rate limiting per route class.
- Secrets via environment/secret manager; never committed.
- QR verification tokens stored as hashes; full tokens never logged [APPROVED ATT-R06].

## 13. Testing strategy

| Level | Tooling [REC, subject to verification] | Scope |
|---|---|---|
| Domain unit | Jest | Policies, state machines, capacity math, permission ceiling |
| Application | Jest with in-memory ports | Use-case orchestration, error mapping |
| Integration | Jest + real PostgreSQL (Docker / Testcontainers) | Repositories, constraints, transactions, row locks |
| Concurrency | Jest + parallel transactions against PostgreSQL | Overbooking, double release, approval-vs-expiration, check-in-vs-finalization ([APPROVED] test lists in `BACKEND_ARCHITECTURE.md` §18.3 and `API_CONTRACTS.md` §10) |
| API / e2e | Supertest against the Nest app | Auth flows, negative authorization and ID-substitution tests, problem details |
| Contract | OpenAPI diff + schema validation of responses | Generated spec equals approved contract |
| Worker | Jest | Retry, dead-letter, duplicate delivery, crash-resume |

Jest compatibility with ESM/TypeScript settings and the chosen Prisma version is verified in Phase 1 (`P0-OD-19`). The existing `backend/functions` uses Vitest; the directive selects Jest for the new backend.

## 14. Docker development environment

See [13](13-dev-environment-tooling.md) §3. Services: `postgres`, `minio`, `mailpit`, `api`, `worker`. Not started in Phase 0.

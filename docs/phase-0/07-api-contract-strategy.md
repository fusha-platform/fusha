# 07 — API Contract Strategy

**Related:** [04 Backend](04-target-backend-architecture.md) · [06 Flutter](06-flutter-integration-blueprint.md) · [12 Parallel Development](12-parallel-development-plan.md) · `docs/backend/API_CONTRACTS.md` (logical operation catalogue, requirements)

**[DIRECTIVE]** REST, OpenAPI as the shared contract, versioning `/api/v1`.
**[APPROVED]** API-R01..R10 principles: server-derived identity, client IDs untrusted, commands vs queries, server validation with strict unknown-field handling recommended, idempotency classes, transport-independent error codes, bounded opaque-cursor pagination, accepted/processing outcomes, negative-authorization and compatibility tests. `API_CONTRACTS.md` §8 says **no common JSON envelope or field names are approved** — so every convention below is **[REC]** pending approval `P0-OD-08`.

---

## 1. Contract source of truth

**[REC] Contract-first, code-verified.**

```mermaid
flowchart LR
  A[Contract PR: contracts/openapi/v1/*.yaml] --> B[Review: backend + mobile + dashboard owners]
  B --> C[Merge to main]
  C --> D[Mock server from spec]
  C --> E[Backend implements with Nest decorators]
  C --> F[Dart client regenerated]
  E --> G[CI: generated spec vs approved spec - must match]
  D --> H[Clients build against mock]
  G --> I[Integration checkpoint]
  F --> H
```

- Location: `contracts/openapi/v1/` (one root `openapi.yaml` + split files per module tag), owned by the contract stream ([12](12-parallel-development-plan.md)).
- The backend uses `@nestjs/swagger` to emit its spec at build time; CI compares it with the approved file using `oasdiff`. Any difference fails CI until the contract PR lands first.
- Linting with Spectral using a Fusha ruleset (naming, required error responses, security on every operation, examples present).

## 2. URL and resource conventions [REC]

> **Reconciled 2026-11-30 (R-07, `docs/phase-0/16-open-decisions-register.md` §6.2):** ADR-0006 governs the route shape: `/api/v1/customer/...` and `/api/v1/management/...` (authentication at `/api/v1/management/auth/...` and `/api/v1/management/me`). The paths in the table below are historical. The provider-context path under `/api/v1/management/providers/` stays open (A3).

> Error format and the no-envelope rule are approved (ADR-0005). Path conventions below remain recommendations; the provider-context path shape is provisional until the Organization mapping (A3) is decided. Pagination (§4.3) is deferred to the first list endpoint.

| Area | Prefix | Auth |
|---|---|---|
| Authentication | `/api/v1/auth/...` | Public / refresh |
| Current user | `/api/v1/me/...` | Customer or any signed-in user |
| Public discovery | `/api/v1/catalog/...` | Optional (guest allowed) |
| Provider context | `/api/v1/providers/{providerType}/{providerId}/...` | Membership + permission; context verified server-side |
| Platform administration | `/api/v1/admin/...` | Platform role + permission + MFA |
| Uploads | `/api/v1/uploads/...` | Purpose-specific |

Rules: plural nouns, kebab-case path segments, camelCase JSON fields, ISO-8601 UTC timestamps with explicit time-zone fields where schedule-local time matters, money as `{ amountMinor: integer, currency: "ILS" }`.

**State transitions are explicit command sub-resources**, never generic `PATCH status` (clients must not set status [APPROVED PRD §10.7]):

| Logical operation (`API_CONTRACTS.md` §4) | Example route [REC] |
|---|---|
| `createRequestBooking` / `createInstantBooking` | `POST /api/v1/me/bookings` (booking type resolved server-side from activity policy) |
| `approveBooking` | `POST /api/v1/providers/{type}/{id}/bookings/{bookingId}/approve` |
| `rejectBooking` | `POST …/bookings/{bookingId}/reject` |
| `cancelBooking` (customer) | `POST /api/v1/me/bookings/{bookingId}/cancel` |
| `submitActivityForReview` | `POST …/activities/{activityId}/versions/{versionId}/submit` |
| `approveProvider` | `POST /api/v1/admin/provider-applications/{applicationId}/approve` |
| `checkInParticipant` | `POST …/check-ins` (body: ticket verification + participant id) |
| `checkInParticipants` | `POST …/group-check-ins` → `202 Accepted` + operation resource |

Internal operations (`reserveCapacity`, `expireCapacityReservation`, `issueTickets`, `finalizeBookingAttendance`, `markParticipantNoShow`, `recordAuditEvent`) have **no HTTP route** [APPROVED].

Route names above are illustrative until each slice's contract PR is approved.

## 3. Request conventions [REC]

| Header | Use |
|---|---|
| `Authorization: Bearer <access token>` | All protected routes |
| `Idempotency-Key` | Required on every booking/financial/check-in command; required or optional per operation elsewhere (`API-04`) |
| `Accept-Language` | Client locale (`ar-PS`, `ar-SA`, `en`, `he`); affects localized content and messages |
| `X-Request-Id` | Client-generated correlation id; echoed in responses |

Unknown fields on command bodies are rejected (`400`, code `unknown_field`) [APPROVED recommendation in API-R05]; queries ignore unknown query parameters only if declared lenient in the spec.

## 4. Responses, errors, pagination [REC]

### 4.1 Success

No envelope for single resources (`200`/`201` returns the resource DTO). Asynchronous commands return `202` with an operation resource `{ id, status, links }` [APPROVED API-R08 accepted/processing outcome].

### 4.2 Errors — RFC 9457 Problem Details

```json
{
  "type": "https://errors.fusha.app/insufficient-capacity",
  "title": "Insufficient capacity",
  "status": 409,
  "code": "insufficient_capacity",
  "detail": "Localized, safe message",
  "requestId": "…",
  "retryable": false,
  "errors": [{ "field": "quantity", "code": "too_large" }]
}
```

(`type` host is a placeholder; `P0-OD-08`.)

Stable `code` registry seeded from the approved categories (`API_CONTRACTS.md` §7): `unauthenticated`, `token_expired`, `mfa_required`, `forbidden`, `account_restricted`, `validation_failed`, `unknown_field`, `not_found`, `state_conflict`, `insufficient_capacity`, `reservation_expired`, `idempotency_conflict`, `idempotency_in_progress`, `concurrency_retry`, `capacity_reconciliation_backlog`, `attendance_window_closed`, `participant_already_checked_in`, `attendance_finalization_in_progress`, `attendance_already_finalized`, `reconciliation_required`, `rate_limited`, `internal_error`. The final list is `API-06` [OPEN].

HTTP mapping: 400 validation, 401 authentication, 403 authorization, 404 not found **and** not visible (no existence leak), 409 state/idempotency/capacity conflicts, 422 not used (one validation status keeps clients simple), 429 rate limit, 503 retryable operational.

### 4.3 Pagination and filtering

- Cursor pagination: `?limit=20&cursor=<opaque>` → `{ "items": [...], "nextCursor": "…" | null }`.
- Cursors are signed/opaque, encode sort keys, and are re-authorized on use [APPROVED API-R09].
- Max `limit` per endpoint declared in the spec.
- Filtering via explicit, documented query parameters per endpoint (no generic query language). Sorting via `sort=` with an allowlist.

## 5. Client generation and consumption

| Client | Approach [REC] |
|---|---|
| Flutter (both apps) | `openapi-generator` `dart-dio` + `json_serializable` → `packages/fusha_api_client` (committed, regenerated by `tool/generate_api_client`) |
| Backend tests | Response validation against the spec in e2e tests (e.g. `jest-openapi` or equivalent, verified in Phase 1) |
| Docs | Swagger UI served only in non-production environments |

## 6. Mock API strategy

- Prism (`stoplight/prism`) mock server run from the approved spec in Docker (`docker compose --profile mock`), using `examples` in the spec.
- Every operation in a contract PR must include at least one success and one error example so mocks are meaningful.
- Flutter integration tests can target the mock; contract-conformance tests run against the real backend before an integration checkpoint is declared complete.

## 7. Versioning and compatibility

| Rule | Detail |
|---|---|
| Major version | In the path (`/api/v1`); `v2` only for breaking redesigns |
| Within v1 | Additive changes only: new endpoints, new optional fields, new enum values **only** if the spec marks the enum as extensible and clients handle unknown values |
| Breaking change detection | `oasdiff breaking` in CI against `main` |
| Deprecation | `Deprecation` and `Sunset` headers; minimum support window for released mobile versions is `API-07` [OPEN] |
| Mobile version gating | `GET /api/v1/client-config` returns minimum supported app version (prevents stranding old clients) [REC] |

## 8. Per-operation contract checklist

Every contract PR satisfies the checklist already approved in `API_CONTRACTS.md` §3 and §10.2 (owning module, auth, authorization and resource scope, request/response schemas, errors, idempotency, transaction boundary, events/outbox effects, limits, tests). The PR template in Phase 1 reproduces it.

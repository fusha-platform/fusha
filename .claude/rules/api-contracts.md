---
paths:
  - "backend/contracts/**"
  - "backend/apps/**"
  - "backend/packages/**"
---

# API contract rules

## Contract workflow
- The contracts in `backend/contracts/openapi/v1` are the source of truth: `customer.yaml` (Customer API, `/api/v1/customer/...`) and `management.yaml` (Management API, `/api/v1/management/...`, with Provider routes under `providers/` and Platform Admin routes under `admin/`). Shared components and path items live once in `shared/` and are referenced with `$ref`; never copy a shared model into a surface document. Change the contract first; the backend and clients follow (ADR-0006).
- Each operation documents:
  - owning module and auth requirement;
  - authorization and resource scope;
  - request and response schemas;
  - error codes;
  - idempotency;
  - side effects;
  - at least one success example and one error example.

## Approved (ADR-0005)
- Errors are RFC 9457 Problem Details (`application/problem+json`) with a stable `code` from `backend/contracts/errors/error-codes.yaml`. Add a code to the registry before using it.
- There is no generic success envelope. Return the resource or result directly.

## Conventions (recommendations, applied consistently)
- Base path `/api/v1/customer` or `/api/v1/management` (ADR-0006). Plural nouns, kebab-case path segments, camelCase JSON fields.
- State transitions are command sub-resources (`POST …/approve`), never a writable `status` field.
- Internal operations have no route: capacity reservation, expiration, ticket issuance, attendance finalization, audit.
- Headers: `Authorization`, `Accept-Language`, `X-Request-Id`, and `Idempotency-Key` where the operation requires it.
- Money is `{ amountMinor, currency }`. Times are ISO 8601 UTC, plus an explicit time zone where schedule-local time matters.
- 404 also covers "exists but not visible to you".
- Additive changes only within v1. Enums are closed unless marked extensible.

## Still open
- Pagination: interim rule (ADR-0007 §9): `{ items, nextCursor }`, newest first, opaque cursor, `limit` at most 100. API-08 can replace it before launch.
- Provider-context path shape: `/api/v1/management/providers/{organizationId}/...` (ADR-0007 §8).
- Web cookie details: decided 2026-11-30 (ADR-0004 amendment, D-A1). The Management refresh token is only the HttpOnly cookie with the CSRF header and exact Origin check; the Customer API never uses cookies (R-05).
- Operations marked `x-status: draft` are not frozen.

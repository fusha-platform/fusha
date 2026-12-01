# Fusha API contracts

The OpenAPI contracts are the source of truth (ADR-0001, ADR-0006). The backend is one process that serves two separate API surfaces, each with its own contract:

| Document                     | Surface                                                                   | Route prefix             | Client               |
| ---------------------------- | ------------------------------------------------------------------------- | ------------------------ | -------------------- |
| `openapi/v1/customer.yaml`   | Customer API                                                              | `/api/v1/customer/...`   | Customer Mobile      |
| `openapi/v1/management.yaml` | Management API (Provider: `/providers/...`, Platform Admin: `/admin/...`) | `/api/v1/management/...` | Management Dashboard |

`openapi/v1/shared/` holds what both documents use, defined once and referenced with `$ref`: `components.yaml` (schemas, responses, headers, security scheme) and `paths/health.yaml`. Surface-specific path items live in `openapi/v1/customer/` and `openapi/v1/management/`, because the refresh-token transport differs per surface (R-05): the Management refresh cookie, its CSRF header and its security scheme are in `management/components.yaml` and never referenced by the Customer document. Identity & Providers (Phase 2) schemas, parameters, responses and examples are in `management/identity-providers.yaml`, and its operations in `management/paths/`.

The Postman collection in `backend/postman/` is generated from `management.yaml` (`npm run postman:generate`); it is not a second specification. Never copy a shared model into a surface document. Each surface document still stands on its own.

## Workflow (contract first)

1. Change the contract in its own pull request, together with any new error codes in `errors/error-codes.yaml`.
2. Consumers review it.
3. The backend implements the operation in the matching surface module. The contract test (`backend/tests/e2e/contract.spec.ts`) fails, per surface, when the implemented operations differ from the non-draft operations of that surface's document, when a draft is implemented, or when a path lacks the surface prefix. It also fails when the process serves a route outside both surfaces and the health probes.
4. Clients consume the operation.

Operations marked `x-status: draft` are proposals and must not be implemented. The Management authentication operations are frozen (2026-11-30). The Customer authentication operations stay draft until the Customer sign-in methods (A6) are decided.

## Checks

From `backend/`:

- `npm run contract:lint` lints both documents with Redocly.
- `npm test` includes the contract and error-registry consistency tests.

## Conventions

- Errors: RFC 9457 Problem Details with a stable `code`.
- No success envelope.

Both are set by `docs/adr/0005-api-error-and-response-conventions.md`. Pagination is not decided yet.

Client generation from the contract (Dart) is now unblocked: the Management authentication operations are the first non-draft product operations. It is not set up yet.

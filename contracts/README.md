# Fusha API contracts

`openapi/v1/openapi.yaml` is the shared contract between the NestJS backend (`backend/api`), Customer Mobile and the Management Dashboard. ADR-0001 makes it the source of truth.

## Workflow (contract first)

1. Change the contract in its own pull request, together with any new error codes in `errors/error-codes.yaml`.
2. Consumers review it.
3. The backend implements the operation. The backend contract test (`backend/api/test/e2e/contract.spec.ts`) fails when the implemented routes and the non-draft contract operations differ.
4. Clients consume the operation.

Operations marked `x-status: draft` are proposals and must not be implemented. The authentication operations are drafts until the open items listed in the file are decided.

## Checks

From `backend/api`:

- `npm run contract:lint` lints the document with Redocly.
- `npm test` includes the contract and error-registry consistency tests.

## Conventions

- Errors: RFC 9457 Problem Details with a stable `code`.
- No success envelope.

Both are set by `docs/adr/0005-api-error-and-response-conventions.md`. Pagination is not decided yet.

Client generation from the contract (Dart) is set up once the first non-draft product operation exists.

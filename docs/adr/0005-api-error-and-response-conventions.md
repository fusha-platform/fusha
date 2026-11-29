# ADR-0005 — API error and success-response conventions

**Status:** Accepted (owner approval, 2026-11-29)
**Resolves:** the "no common JSON envelope approved" gap in `API_CONTRACTS.md` §8, for errors and success envelopes only.

## Decision

1. API errors use RFC 9457 Problem Details (`application/problem+json`).
2. Every problem response includes a stable application-specific `code`. Clients localize from `code`, never from server text.
3. There is no generic success-response envelope. Successful responses return the resource or result DTO directly.
4. These conventions are defined once in OpenAPI (shared schemas and responses) and once in the backend (a global exception filter), so Flutter clients receive predictable errors.

## Consequences

- The Problem Details object contains `type`, `title`, `status`, `code` and `requestId`. Optional members are `detail` (safe text only), `errors` (field-level validation entries) and `retryable`.
- Stable error codes are registered in `backend/contracts/errors/error-codes.yaml`. Codes are added there before use.

## Still open

- Pagination conventions. Decide before the first list endpoint (API-08).
- The final `type` URI base (`about:blank` is used until a documentation host exists).

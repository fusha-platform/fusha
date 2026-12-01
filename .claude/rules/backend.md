---
paths:
  - "backend/**"
---

# Backend rules (NestJS)

## Structure
- A module is laid out as `domain/`, `application/`, `infrastructure/`, `presentation/`, `<module>.module.ts`, and `index.ts` (its public API). Create a layer only when it has content.
- Import another module only through its `index.ts`. Never import another module's Prisma models or repositories.
- Shared technical code lives in `backend/packages/shared/`. It must not contain business rules.
- One process (ADR-0006): `backend/apps/server` (`ServerModule`, `main.ts`) is the only entry point. It mounts the shared platform once and the two API surfaces under the route tree in `apps/server/src/api-surfaces.ts`.
- `backend/apps/customer_api` (`/api/v1/customer`) and `backend/apps/management_api` (`/api/v1/management`, with `provider/` at `/providers` and `platform_admin/` at `/admin`) hold only presentation wiring and surface-specific auth requirements. Surfaces never import each other, Provider and Platform Admin routes never import each other, and packages never import an app (ESLint `no-restricted-imports`).
- Business modules live in `backend/packages/modules/` and are shared by both surfaces. Never duplicate domain, application or persistence code per surface. Do not add a second process or service without an owner decision.

## NestJS building blocks (reference: `docs/phase-1/03-nestjs-reference-alignment.md`)
- Controllers decide *what* to do with a request and stay thin: route decorators, `@Param`/`@Query`/`@Body`, and a call to an `@Injectable()` service injected through the constructor. Services decide *how* and hold the business logic.
- DTOs are classes (not interfaces) so the pipes can read their metadata at runtime. One class per file in the controller's `dto/` folder, named `<name>.dto.ts`. DTO class names match the contract schema names.
- Validation is `class-validator` decorators on the DTO, enforced by the global `ValidationPipe` (`packages/shared/src/http/validation.ts`). Do not bind `ValidationPipe` per route.
- UUID path parameters use `ParseUUIDPipe` (`@Param('id', ParseUUIDPipe) id: UUID`), so a malformed id is rejected before the handler.
- Non-default status codes use `@HttpCode(HttpStatus.<NAME>)`, never a bare number.
- Services throw `ApplicationError` (transport-independent), never `HttpException`. The global `ProblemDetailsFilter` maps errors to HTTP. Controllers do not wrap calls in try/catch to translate errors; they catch only to undo transport side effects (for example, clearing a cookie) and rethrow.
- Guards implement `CanActivate` and are bound with `@UseGuards` at the narrowest scope that fits. Authentication is the global guard.
- The Nest CLI (`nest g module|controller|service|guard`) may scaffold files, but tests go in `tests/`, not in generated `*.spec.ts` files next to the source.

## Transactions and concurrency (when these domains are implemented)
- Capacity changes:
  1. Lock the schedule row.
  2. Expire due holds for that schedule, in bounded batches. If the backlog exceeds the batch, return the retryable backlog outcome and allocate nothing.
  3. Revalidate, then write.
- Check-in and attendance finalization both lock the parent booking row. Keep the claim/lease/fencing protocol as approved.
- Use database time inside capacity and attendance transactions. Never trust client time.
- Do not run external side effects (FCM, email, HTTP, object storage writes) inside a transaction. Write an outbox event in the same transaction instead.

## Idempotency and outbox
- Client-submitted booking commands require an idempotency key, and check-in is duplicate-safe (`docs/backend/API_CONTRACTS.md` §3.2). Every other command defines its idempotency requirement in its contract.
- Store the idempotency record in the same transaction as the business result. Same key with the same normalized payload replays the result; same key with a different payload is an idempotency conflict.
- Outbox events have unique ids. Consumers deduplicate.

## Auth and permissions
- Non-public routes are denied by default. A route must be marked public explicitly, or declare its authorization requirement.
- Access-token claims are hints. Re-read account status and roles for high-impact operations.
- Permission identifiers come from the recorded catalogue (ADR-0007 §7, in code `PLATFORM_PERMISSIONS` and `ROLE_PERMISSIONS`). Do not invent new ones: a new identifier is a recorded decision first.
- Platform routes use `@RequirePlatformPermission` with `PlatformPermissionGuard`; Provider Dashboard routes use `@RequireOrganizationPermission` with `OrganizationPermissionGuard`. Both fail closed when no permission is declared.
- Every authorization change bumps the user's `authz_ver` (`IdentityDirectory.bumpAuthorizationVersion`) inside the same transaction, and every security-sensitive change writes an audit record (`AuditService.record`) there too.

## Prisma and PostgreSQL
- Use committed SQL migrations. Never run `db push` outside local development.
- Snapshots are write-once. Money is integer minor units plus an ISO 4217 currency. Timestamps are `timestamptz` in UTC.
- Do not add commercial tables before their schema gate is approved.

## API surface
- Implement only operations present in `backend/contracts/openapi/v1`. Each surface's generated document must match its own contract (`customer.yaml`, `management.yaml`).
- Errors are RFC 9457 Problem Details with a stable `code` registered in `backend/contracts/errors/error-codes.yaml`. There is no success envelope (ADR-0005). Never leak stack traces, secrets or whether a resource exists.

## Logging
- Use structured logs with a correlation id.
- Never log tokens, passwords, QR secrets or unnecessary personal data.
- Logs are not audit records.

## Firebase
- The only allowed Firebase use is `firebase-admin` messaging inside a future FCM notifications adapter.

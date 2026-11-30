# Phase 1 — Alignment with the NestJS reference course

**Date:** 2026-11-30
**Reference:** "NestJS Course for Beginners - Build Server-Side Applications" (freeCodeCamp.org, Scrimba course by Don; YouTube `21_I-12f5JE`, 1 h 27 min). Studied from the complete English auto-generated captions, not from the description only.
**Owner direction:** follow the reference's approach as closely as technically possible, without replacing the approved stack or changing approved domain decisions.

## 1. What the reference teaches

The course builds the `profiles` feature of a demo app (DevMatch) with NestJS fundamentals:

| Topic | Reference approach |
|---|---|
| Structure | Feature module per domain (`profiles.module.ts`, `profiles.controller.ts`, `profiles.service.ts`) scaffolded with the Nest CLI (`nest g module/controller/service/guard`). |
| Controllers | Thin. Route decorators (`@Get`, `@Post`, `@Put`, `@Delete`), `@Param`, `@Query`, `@Body`. "The controller decides what to do, the service decides how." |
| Status codes | `@HttpCode(HttpStatus.NO_CONTENT)` for delete (204). Nest defaults otherwise (201 for POST). |
| DTOs | Classes, not interfaces, because pipes read class metadata at runtime. One file per DTO in a `dto/` folder (`create-profile.dto.ts`, `update-profile.dto.ts`). |
| Services | `@Injectable()`, injected through the controller constructor. IDs generated on the server with `crypto.randomUUID()`. |
| Persistence | An in-memory array in the service. The course says explicitly that it does not use an ORM or a database. |
| Exceptions | Built-in `HttpException` and `NotFoundException`, which bubble up from the service. The course then recommends, as the app grows, that services throw non-HTTP errors so they stay reusable outside HTTP, with the HTTP layer choosing the HTTP exception. A custom exception filter gives more control. |
| Pipes | `ParseUUIDPipe` on `:id` parameters (transformation). `ValidationPipe` with `class-validator` (`IsString`, `Length`, `MinLength`) and `class-transformer`, first per route, then bound globally in `main.ts` (recommended). |
| Guards | `CanActivate` returning true or false (false gives 403), bound with `@UseGuards` at method, controller or global scope. Authorization in practice through the Passport integration (mentioned, not built). |
| Not covered | Database or ORM, authentication, authorization logic, tests ("we're not going to be writing tests in this course"), background jobs, events, deployment. The outro lists them as next steps: Prisma or TypeORM, Passport with role-based guards, password hashing, Jest unit and e2e tests, Swagger through the Nest CLI plugin, and deployment. |

## 2. Comparison with Fusha

| Reference pattern | Fusha before | Action |
|---|---|---|
| Feature module + controller + `@Injectable` service, DI through constructor | Same (`identity` module, `ManagementAuthController`, `AuthenticationService`) | Kept |
| Thin controller, logic in service | Same | Kept; recorded as a rule |
| DTO classes, one per file in `dto/`, `*.dto.ts` | Classes, but all in one `management-auth.dto.ts` | **Adopted**: `apps/management_api/src/auth/dto/*.dto.ts` |
| `@HttpCode(HttpStatus.X)` | Numeric `@HttpCode(204)` | **Adopted** |
| Global `ValidationPipe` + `class-validator` + `class-transformer` | Same, stricter (`whitelist`, `forbidNonWhitelisted`, `transform`) | Kept |
| `ParseUUIDPipe` on `:id` params | No `:id` routes exist yet | **Adopted as a rule** for the first such route |
| Services throw non-HTTP errors; the HTTP layer maps them; a custom exception filter | Services throw `ApplicationError`; the global `ProblemDetailsFilter` maps it | Kept (already the reference's recommended direction) |
| Guards with `CanActivate` and `@UseGuards` | Global `AuthenticationGuard`, route-level `ManagementCsrfGuard` | Kept |
| Nest CLI scaffolding | Not documented | **Allowed**, with tests kept in `tests/` |

## 3. Necessary differences

- **Persistence.** The reference keeps data in memory. Fusha uses PostgreSQL through Prisma (ADR-0001), which the course itself suggests as the next step.
- **Error body.** The reference returns Nest's default `{ statusCode, message, error }`. Fusha returns RFC 9457 Problem Details with a stable `code` (ADR-0005, approved).
- **Errors in services.** The reference first throws `NotFoundException` in the service as a beginner shortcut. Fusha uses the reference's "as the app grows" approach from the start, because services are shared by two API surfaces (ADR-0006).
- **No per-route try/catch.** The reference shows a try/catch in the controller to translate errors. Fusha does this once in the global filter, the "custom exception filter" option the reference names, so controllers do not repeat it.
- **No Passport.** The reference mentions Passport but builds no authentication. Fusha's authentication is already implemented and tested to the approved decisions (D-A1 to D-A5): EdDSA tokens with a surface audience, session checks on every request, and cookie transport with CSRF protection. Passport (`@nestjs/passport`, `passport-jwt`) would add dependencies and a strategy layer without changing behavior. It remains an option if the owner wants it.
- **No Swagger CLI plugin.** The reference's author likes the plugin that generates OpenAPI from decorators. Fusha is contract-first (ADR-0006): the YAML in `backend/contracts` is the source of truth, and the generated document is only compared against it in tests. The plugin needs the Nest compiler, or extra `ts-jest` transformer configuration, while Fusha builds with plain `tsc`. Hand-written `@ApiProperty` decorators keep the generated document independent of build tooling.
- **Tests.** The reference writes none. Fusha keeps its unit, e2e and PostgreSQL integration suites (`.claude/rules/testing.md`).
- **DTO class names** match the contract schema names (`SignUpRequest`) rather than the reference's `CreateProfileDto` style, so the code and the OpenAPI contract use one vocabulary.

## 4. Result

No approved decision, route, schema or behavior changed. The changes are structural conventions only: DTO files, the status-code enum, and the documented rules in `.claude/rules/backend.md` ("NestJS building blocks").

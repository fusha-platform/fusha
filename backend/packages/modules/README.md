# Business modules

Add a module here only after its domain contract and implementation gate are approved. See `docs/backend/OPEN_DECISIONS.md` (BMS-R05..R07) and `docs/phase-0/16-open-decisions-register.md`.

Existing: `identity` (Phase 1 scope only, R-01: users, credentials, external identities, sessions, refresh tokens, email verification, password reset, authentication; no platform roles, memberships or permissions).

Planned modules: `providers`, `catalog`, `publishing`, `scheduling`, `bookings`, `tickets`, `attendance`, `discovery`, `notifications`, `administration`, `audit`, `engagement`. `providers` depends on the open Organization mapping (A3).

## Module layout

```text
<module>/
├── domain/          entities, value objects, policies, repository ports (no NestJS, Prisma or HTTP imports)
├── application/     use cases, ports, transaction boundaries
├── infrastructure/  Prisma repositories, adapters
├── presentation/    controllers and DTOs (match contracts/openapi/v1)
├── <module>.module.ts
└── index.ts         the only surface other modules may import
```

Create a layer only when it has content. A module never imports another module's internals or writes its tables.

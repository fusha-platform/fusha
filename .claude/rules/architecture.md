# Architecture rules

## Sources of truth
- Product scope: `docs/product/PRD.md`. Entities and invariants: `docs/backend/DATA_MODEL.md`. Module ownership and protocols: `docs/backend/BACKEND_ARCHITECTURE.md` §4 and §8–§11. Accepted principles and open items: `docs/backend/OPEN_DECISIONS.md`, including §16.
- Infrastructure statements in those documents (Firestore, Cloud Functions, Firebase Auth, Rules, App Check) are superseded by `docs/adr/0001-nestjs-postgresql-platform.md`. Their domain rules are not superseded.
- Open decisions are listed in `docs/phase-0/16-open-decisions-register.md`. When a task depends on one, isolate it and report it.

## Backend modules and ownership
Planned modules: identity, providers, catalog, publishing, scheduling, bookings, tickets, attendance, discovery, notifications, administration, audit, engagement. Create a module only when its gate is approved. Only the owning module writes its tables. Other modules call its public `index.ts` API or consume its outbox events.

## Layers
- Domain: no NestJS, Prisma, HTTP, AWS or Firebase imports.
- Application: use cases, ports and transaction boundaries. No HTTP types.
- Infrastructure: Prisma repositories and adapters.
- Presentation: thin controllers and DTOs.

## Server-authoritative domains
Capacity, booking status, holds, tickets, check-in, attendance finalization, roles, memberships, permissions, provider and activity approval, and payments. Clients only request commands. The server validates current state.

## Authorization
- There are three dimensions: platform role, provider membership role and granular permission. One account may hold several roles, each with independently scoped permissions.
- A selected provider context is a hint, never a grant.
- Client-supplied IDs are untrusted. Resolve the real resource scope on the server.
- Safeguards (`docs/adr/0003-identity-authorization-safeguards.md`): last Super Admin protection, separation of duties, delegation ceiling, independent prior approval for sensitive grants, explicit reactivation of Disabled accounts, no self-granting.
- Organizations (A3, ADR-0007): one `Organization` entity typed Business or Organizer, one membership model scoped to one organization, branches for Business organizations only. Organizer branches and Organizer-Business links (AUTH-05) stay open.

## Applications
Customer Mobile and the Management Dashboard web application are separate. The Provider Dashboard and the Platform Admin Dashboard are independent dashboards inside the web app (ADR-0002). They have separate route trees, shells and features, and neither imports the other's feature code.

## Conflicts
Never silently change an approved rule. Record conflicts in the open-decisions register, with options and a recommendation.

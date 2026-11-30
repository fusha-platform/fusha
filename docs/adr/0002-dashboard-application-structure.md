# ADR-0002 — Provider Dashboard and Platform Admin Dashboard in one Flutter Web application

**Status:** Accepted (owner approval, 2026-11-29)

## Context

The Provider Dashboard and the Platform Admin Dashboard are **independent dashboards** with separate permissions and responsibilities (owner decision; `OPEN_DECISIONS.md` BMS-R03 lists them as separate product surfaces). `OPEN_DECISIONS.md` §12 records the deployment unit as "one Flutter Web app with separate Provider and Platform Admin logical contexts".

## Decision

For now, both dashboards are delivered from the single Flutter Web application `frontend/apps/management_dashboard` (path per ADR-0006). This is a **deployment decision only**. The two dashboards keep:

- separate navigation and route structures,
- separate application shells and user experiences,
- independent authorization and permission boundaries,
- independent responsibilities and workflows,
- no access to provider functionality from platform-admin-only contexts, or to platform administration from provider contexts.

They are never described or built as one combined dashboard. The code stays modular, with no shared feature folders across the two dashboards beyond genuinely shared infrastructure. That keeps a later split into separately deployable applications possible.

The Customer Mobile application remains a separate application.

## Consequences

- The backend authorizes every request independently. A UI context is never an authorization grant (AUTH-11).
- Provider and platform-admin routes live under separate route trees and shells. Feature code for one dashboard does not import feature code of the other.

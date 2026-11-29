# ADR-0003 — Identity and authorization safeguards

**Status:** Accepted. These are owner-approved principles, recorded here on 2026-11-29 because the repository documents did not record all of them.

## Context

`OPEN_DECISIONS.md` §2.1 records the three authorization dimensions, the provider-membership permission ceiling, the separation of account and membership status, and the "context is never a grant" rule. The owner confirmed further principles that were missing, or listed only as open items (AUTH-06, AUTH-07; `SECURITY_RULES.md` §4.3).

## Decision — approved principles

1. Platform roles, provider membership and account status are separate concepts.
2. Account states are `Active`, `Suspended` and `Disabled`.
3. One account may hold multiple roles, each with independently scoped permissions.
4. **Last Super Admin protection:** the last active Super Admin cannot be removed, demoted, suspended or disabled.
5. **Separation of duties:** for high-impact actions, the actor who requests or initiates an action is not the actor who approves it.
6. **Delegation authority ceiling:** a grantor can never grant authority beyond their own effective authority. This applies to provider memberships and to platform-role delegation.
7. **Independent prior approval:** sensitive or high-impact permission grants and scope expansions require prior approval by an independent authorized actor before they take effect.
8. **Explicit reactivation:** a `Disabled` account returns to `Active` only through an explicit, authorized and audited reactivation operation. It never happens automatically.
9. **Profile completion and onboarding are separate:** user profile completion and provider onboarding (ProviderApplication) are distinct state machines.
10. A user cannot grant themselves additional authority or bypass the applicable approval process.

## Consequences

- These principles are enforced server-side as domain policies, with tests. They are not enforced only in UI or controllers.
- Every such action is audited.

## Still open (operational detail)

These remain open under the existing items and are not decided here: which actions count as high-impact, approver eligibility, approval expiry, break-glass recovery, Super Admin bootstrap (AUTH-06); suspended/disabled session and token effects (AUTH-07); MFA factors and step-up (AUTH-08); the permission catalogue (AUTH-02).

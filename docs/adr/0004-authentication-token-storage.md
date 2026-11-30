# ADR-0004 — Backend-managed authentication and token-storage principles

**Status:** Accepted (owner approval, 2026-11-29). Amended 2026-11-30: web cookie, CSRF, token parameters and surface-bound refresh transport decided (owner approval of Batch 1, `docs/phase-0/16-open-decisions-register.md` §6).

## Decision

1. The NestJS backend manages authentication and authorization.
2. Access tokens are short-lived Bearer credentials.
3. The backend is authoritative for authorization decisions. Client-side role or permission information is never authoritative.
4. Authentication tokens are never stored in browser `localStorage`.
5. Mobile refresh tokens use platform-secure storage (iOS Keychain, Android Keystore).
6. Web refresh tokens should use a secure `HttpOnly` cookie, subject to the final hosting and domain configuration.
7. Refresh-token rotation and reuse detection are required.
8. Web and mobile token-storage strategies are kept separate.

## Amendment 2026-11-30 (Batch 1)

9. **Refresh transport is bound to the API surface (R-05).** The Customer API carries the refresh token in the request and response body and never uses cookies. The Management API uses an HttpOnly cookie only and never returns the refresh token in a body.
10. **Same-site rule (D-A1).** The Management Dashboard and the API are always same-site (same origin, or subdomains of one registrable domain). Cross-site cookie authentication is prohibited. The refresh cookie is `HttpOnly`, `Secure` in production, `SameSite=Strict`, host-only (no `Domain`), with `Path=/api/v1/management/auth`. Operations that set, read or clear it require an exact allowed `Origin` and the custom header `X-CSRF-Protection: 1`. Localhost development relaxes `Secure` only through explicit configuration, which startup rejects in staging and production. Hosting (P0-OD-22) now only chooses domain names.
11. **Tokens (D-A4).** Access tokens are asymmetrically signed JWTs (EdDSA) with `kid`, a surface-specific audience (`customer` or `management`), and the claims `sub`, `sid`, `aud`, `authz_ver`, `amr`, `auth_time`. They never contain roles or permissions. Refresh tokens are opaque, stored hashed, rotated on every use, with reuse detection that revokes the session. Configurable defaults: access 10 minutes; Customer refresh idle 30 days and absolute 90 days; Management refresh idle 12 hours and absolute 7 days.
12. **Account state and recovery (D-A2, D-A3).** Suspended and Disabled accounts cannot sign in or refresh; the state is revealed only after the credentials verify. Suspending or disabling an account, and resetting a password, revoke every active session.

Contract: `backend/contracts/openapi/v1/management/paths/auth.yaml` (frozen). Customer drafts: `backend/contracts/openapi/v1/customer/paths/auth.yaml`.

## Still open

- Customer Mobile sign-in methods (A6). The Customer authentication operations stay draft until it is decided. The Management Dashboard methods (Email + Password, Google Sign-In; Phone OTP deferred) are recorded in `OPEN_DECISIONS.md` §2.1 item 8. They are not proof that the customer methods were approved.
- MFA factors (AUTH-08, P0-OD-06), before Phase 2 admin operations.
- Signing-key storage and operated rotation (OPS-05), before production.

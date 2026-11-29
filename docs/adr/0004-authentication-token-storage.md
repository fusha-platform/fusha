# ADR-0004 — Backend-managed authentication and token-storage principles

**Status:** Accepted (owner approval, 2026-11-29)

## Decision

1. The NestJS backend manages authentication and authorization.
2. Access tokens are short-lived Bearer credentials.
3. The backend is authoritative for authorization decisions. Client-side role or permission information is never authoritative.
4. Authentication tokens are never stored in browser `localStorage`.
5. Mobile refresh tokens use platform-secure storage (iOS Keychain, Android Keystore).
6. Web refresh tokens should use a secure `HttpOnly` cookie, subject to the final hosting and domain configuration.
7. Refresh-token rotation and reuse detection are required.
8. Web and mobile token-storage strategies are kept separate.

## Still open

- The exact web cookie attributes, CSRF protection, `SameSite` policy and domain layout. These must be finalized during Phase 1, before the authentication contract is frozen. They depend on hosting (P0-OD-22).
- Customer Mobile sign-in methods (A6). The Management Dashboard methods (Email + Password, Google Sign-In; Phone OTP deferred) are recorded in `OPEN_DECISIONS.md` §2.1 item 8. They are not proof that the customer methods were approved.
- Access-token lifetime and signing algorithm (P0-OD-05). MFA factors (AUTH-08, P0-OD-06).

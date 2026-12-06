# Fusha API in Postman

`Fusha API.postman_collection.json` holds every implemented Management API operation, plus the health probes. `Fusha Local.postman_environment.json` is a safe environment template: secret values are empty.

Both files are **generated** from the OpenAPI contract `contracts/openapi/v1/management.yaml`, which stays the only API specification. Do not edit them by hand. After a contract change, run this from `backend/`:

```bash
npm run postman:generate
```

`npm test` fails when the committed files differ from the contract or from the routes the server implements.

The **Customer Authentication** folder holds the Customer API sign-up, sign-in (password, Google, Apple), MFA, refresh, sign-out, email verification, password reset and `me` requests. On that surface the refresh token travels in the request and response body, never in a cookie: the sign-in and refresh requests save `accessToken` and `refreshToken` to the environment. Set `appleIdToken` (and `googleIdToken`) to a real provider token yourself; the collection never stores one. Customer discovery requests are not in the collection yet.

## Import

1. In Postman: **Import**, then select both JSON files.
2. Select the **Fusha Local** environment (top right).
3. Set `email` and `password` (secret) to an account on your local server. Never put real or production credentials in an environment you export or share.

## Run the API locally

```bash
docker compose -f docker/compose.yaml up -d postgres mailpit
npm run prisma:migrate:deploy
npm run start:dev
```

Local settings that matter for Postman (`.env`, see `.env.example`):

- `MANAGEMENT_COOKIE_SECURE=false`: the refresh cookie is sent over plain `http://localhost`.
- `CORS_ORIGINS=http://localhost:8080`: must contain the environment's `origin` value exactly.
- `MFA_ENCRYPTION_KEY`: optional locally. Without it, authenticator enrollments stop working when the server restarts; set one to keep them (see `.env.example`).

Emails (verification, password reset, invitations, application decisions) arrive in Mailpit at http://localhost:8025. Copy the `token` from a link into the `emailToken` variable.

## Authentication

- **Access token.** **Sign in with email and password** (or Google) stores `accessToken` automatically. The collection sends it as `Authorization: Bearer {{accessToken}}`. It lives for 10 minutes.
- **Refresh token (Management).** It is only ever the HttpOnly `fusha_mgmt_rt` cookie, which Postman's cookie jar keeps for `localhost`. It is never in a response body: the tests check this. **Refresh session** rotates it and stores the new access token. Never copy the cookie into a variable or header.
- **CSRF.** Sign in, Google sign-in, Refresh session and Sign out send `X-CSRF-Protection: 1` and `Origin: {{origin}}`, as the server requires. Requests without them get `403 csrf_check_failed`.
- **Stale tokens.** Authorization changes (approval making you an Owner, accepting an invitation, a role grant) bump `authz_ver`. Your current access token then answers 401. Run **Refresh session** or sign in again.
- **MFA (Admin and Super Admin).** Platform Administration requests need a session that completed MFA. An account with an authenticator gets `202` from **Sign in** with a `challengeToken` (captured automatically) instead of a session. Put the current 6-digit code from your authenticator in `totpCode` (or a recovery code in the request body), then run **Complete sign-in with a second factor**. To enroll: **Start TOTP enrollment** shows the secret once. Add it to your authenticator; Postman does not store it. Then put a current code in `totpCode` and run **Confirm TOTP enrollment**. Save the recovery codes it returns somewhere safe. Finally run **Refresh session**. A code works only once, and codes are limited to 10 attempts per 15 minutes per account.

## A typical walkthrough

1. **Authentication**: Create an account, then confirm the email with the token from Mailpit (`emailToken`), then sign in.
2. **Provider Applications**: Start a provider application (stores `applicationId`), then Submit for review.
3. Sign in as a reviewer, completing the MFA challenge: an Admin or Super Admin, other than the applicant, with an enrolled authenticator. For the first two Super Admins on a fresh database, use the server CLI: `npm run build && npm run identity:bootstrap-super-admins -- first@example.com second@example.com`.
4. **Platform Administration**: The review queue, then Approve (stores `organizationId`).
5. Sign in as the applicant again (the old token is stale). **Organizations**: profile and branches (stores `branchId`). **Memberships**: invite an existing account (`inviteEmail`; stores `membershipId`).
6. Sign in as the invitee. **Identity**: `listMyMemberships` stores the pending `membershipId`. **Memberships**: Accept an invitation.

Every request has tests for the documented status code and, on success, the contract's required fields. Errors are checked to be Problem Details with a `code`. Saved example responses show the success and error shapes from the contract.

## Variables

| Variable                                                                                             | Set by            | Purpose                                                                       |
| ---------------------------------------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------- |
| `baseUrl`, `origin`                                                                                  | template          | API base URL; the dashboard origin sent with cookie operations                |
| `email`, `password`, `newPassword`                                                                   | you               | Credentials of a local test account (`password` and `newPassword` are secret) |
| `emailToken`                                                                                         | you, from Mailpit | Verification or password-reset token                                          |
| `googleIdToken`                                                                                      | you               | A Google ID token for a configured `GOOGLE_CLIENT_IDS` client                 |
| `accessToken`                                                                                        | tests             | Captured on sign-in and refresh                                               |
| `applicationId`, `organizationId`, `membershipId`, `branchId`, `requestId`, `userId`, `targetUserId` | tests             | Captured from create, approve, list and lookup responses                      |
| `inviteEmail`, `lookupEmail`                                                                         | you               | Account to invite; email for the admin account lookup                         |

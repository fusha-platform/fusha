# Testing rules

## Done means verified
A change is complete only when its required checks pass. Do not claim that tests or CI passed without running them. Report failures with their output, and name anything you could not run.

## Backend (`backend/api`)
- Write Jest unit tests for every policy, state transition and shared primitive.
- Write integration tests against real PostgreSQL (Docker) for repositories, constraints and transactions. Do not mock the database for capacity, booking or attendance logic.
- When those domains exist, concurrency tests are required for:
  - overbooking;
  - double release;
  - approval vs expiration, and rejection vs expiration;
  - cancellation vs approval;
  - check-in vs finalization;
  - duplicate check-in;
  - idempotent replay and idempotency conflict.
- Write Supertest e2e tests for routes, covering success, validation failure, 401 and 403, and resource-ID substitution. Errors must be Problem Details with the registered `code`.
- Contract checks: lint the OpenAPI document, and validate implemented routes against it.

## Flutter
- Cubit/BLoC tests for state sequences, including documented error codes.
- Networking tests with fake HTTP adapters. No real network in tests.
- Widget tests in both LTR and RTL. Run the `flutter-ui-verify` matrix for UI changes.
- Run l10n completeness checks for every supported locale.
- No emoji in rendered strings.

## Data
- Use synthetic data only. Never point tests at shared or production databases.

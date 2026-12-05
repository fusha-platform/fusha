# Fusha Flutter workspace

A Dart pub workspace with Melos. The workspace members and Melos scripts are defined in `pubspec.yaml` (Melos 7+ reads its configuration from there; there is no `melos.yaml`). Run every command below from this directory.

- Apps: `apps/customer_app` (Customer Mobile; Dart package name `customer_mobile`) and `apps/management_dashboard` (Management Dashboard web app: the independent Provider Dashboard and Platform Admin Dashboard, ADR-0002).
- Packages: `app_core`, `design_system`, `shared_models`, `shared_services`, `shared_widgets`. FCM is added with the notifications domain.
- Shared Flutter SDK: `sdk/` (`localization`, `route_navigator`, `nerd`, `needle`, `networking`, `local_storage`, `monitoring` and more), consumed as path dependencies. See the SDK rules in the root `CLAUDE.md`.
- Design contract: `DESIGN.md`. Rules: `.claude/rules/flutter.md` at the repository root.
- API contracts: `../backend/contracts/openapi/v1/customer.yaml` (Customer Mobile, `/api/v1/customer`) and `management.yaml` (Management Dashboard, `/api/v1/management`).

## Localization

App strings live in `apps/*/lib/l10n/intl_<locale>.arb` and are generated with the SDK localization workflow (activate the generator once with `dart pub global activate intl_utils`):

```bash
dart run melos run l10n
```

## Checks

```bash
dart run melos bootstrap
dart format --output=none --set-exit-if-changed apps packages tool
dart run melos run analyze_dart
dart run melos run analyze_flutter
dart run melos run test_dart
dart run melos run test_flutter
```

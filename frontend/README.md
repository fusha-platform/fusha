# Fusha Flutter workspace

A Dart pub workspace with Melos. The workspace members and Melos scripts are defined in `pubspec.yaml` (Melos 7+ reads its configuration from there; there is no `melos.yaml`). Run every command below from this directory.

- Apps: `apps/customer_app` (Customer Mobile; Dart package name `customer_mobile`) and `apps/management_dashboard` (Management Dashboard web app: the independent Provider Dashboard and Platform Admin Dashboard, ADR-0002).
- Packages: `app_core`, `design_system`, `shared_models`, `shared_services`, `shared_widgets`. No Firebase package exists; FCM is added with the notifications domain.
- Design contract: `DESIGN.md`. Rules: `.claude/rules/flutter.md` at the repository root.
- API contracts: `../backend/contracts/openapi/v1/customer.yaml` (Customer Mobile, `/api/v1/customer`) and `management.yaml` (Management Dashboard, `/api/v1/management`).

## Checks

```bash
dart run melos bootstrap
dart format --output=none --set-exit-if-changed apps packages tools
dart run tools/check_ui_text.dart     # l10n completeness, no emoji
dart run melos run analyze_dart
dart run melos run analyze_flutter
dart run melos run test_dart
dart run melos run test_flutter
```

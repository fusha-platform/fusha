# Fusha Flutter workspace

A Dart pub workspace with Melos. The workspace members and Melos scripts are defined in `pubspec.yaml` (Melos 7+ reads its configuration from there; there is no `melos.yaml`). Run every command below from this directory.

- Apps: `apps/customer_mobile` (Customer Mobile) and `apps/management_dashboard` (Management Dashboard web app: the independent Provider Dashboard and Platform Admin Dashboard, ADR-0002).
- Packages: `app_core`, `design_system`, `shared_models`, `shared_services`, `shared_widgets`, `firebase_backend` (to be reduced to FCM only).
- Design contract: `DESIGN.md`. Rules: `.claude/rules/flutter.md` at the repository root.
- API contract: `../backend/contracts/openapi/v1/openapi.yaml`.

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

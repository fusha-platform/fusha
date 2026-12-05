# Shared Services

Shared cross-feature services for the Fusha monorepo.

This package provides a dedicated location for services that are genuinely
shared across multiple features or applications.

## Responsibility

The package is responsible for:

- Hosting reusable cross-feature service abstractions and implementations.
- Providing shared service capabilities when multiple features need them.
- Exposing approved public APIs through `shared_services.dart`.

## Architecture Boundaries

The package must remain focused on shared service responsibilities.

The following do not belong here:

- Firebase-specific implementations. Firebase is used only for FCM, through the SDK's `firebase_cluster`, when the notifications domain is scheduled.
- Feature-specific services, which belong inside their respective features.
- UI components and widgets, which belong in `shared_widgets` or `design_system`.
- Business logic and domain-specific rules, which belong in their respective
  domain layers.

## Current services

| Area | Contents |
|---|---|
| `src/network/` | `ApiClient` for the Fusha REST API `/api/v1`, on the SDK `networking` `APIClient`: base-URL configuration (`ApiConfig`, `--dart-define=API_BASE_URL`), `X-Request-Id`, `Accept-Language` and Bearer headers added through `addInterceptor`, RFC 9457 Problem Details parsing, and mapping of the SDK's `RemoteFailure` to `app_core` failures with the stable `code`. No feature logic. |
| `src/localization/` | `installMergedMessageLookup()`: lets the app's generated localizations and the SDK's `Translate` serve the same locale. |
| `src/monitoring/` | `FushaTracking`, the configuration for the SDK `monitoring` `Tracker` (no provider approved yet). |
| `src/preferences/` | `ThemePreferenceCubit` (system/light/dark) and `LocalePreferenceCubit` (only locales the app ships), on the SDK's `nerd`, persisted through `PreferenceStore` on the SDK's `local_storage`. Non-sensitive data only; tokens never go here. |

## Dependencies

`app_core`, `design_system` (for `AppThemeMode`), and the SDK packages `networking`, `nerd`, `local_storage`, `localization` and `monitoring`.

## Structure

```text
lib/
├── shared_services.dart
└── src/
```

The `src/` directory contains internal implementations and supporting code.
Its structure will evolve as actual shared services are introduced.

## Public API

Consumers should import the package through:

```dart
import 'package:shared_services/shared_services.dart';
```

Internal implementation files must not be imported directly by other packages.

## Development Guidelines

- Add a service only when it has a genuine cross-feature reuse case.
- Keep feature-specific responsibilities within their owning features.
- Do not add Firebase code here; Firebase Auth, Firestore and Storage are not used.
- Expose only intentionally public APIs through the barrel file.
- Add tests for actual service behavior when services are introduced.

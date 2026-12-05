---
paths:
  - "frontend/**"
---

# Flutter rules

## Architecture
- Feature-first layout: `features/<feature>/{presentation,domain,data}`. App wiring lives in `core/` (di, routing, session, config).
- The shared SDK in `frontend/sdk/` is the foundation; follow the "Flutter shared SDK" rules and the dot-shorthand convention in the root `CLAUDE.md`.
- State: Cubit by default; BLoC when you need event transformation, both through the SDK's `nerd`. Routing: the SDK's `route_navigator` only (`NavRoute` and `GoRouteNavigator`; go_router stays inside the SDK, and apps never import it). DI: get_it through the SDK's `needle`. Do not introduce other state, routing or DI libraries.
- Repositories return `Result<T>` from `app_core` and do not throw across the boundary. Map API errors to `Failure` subtypes that carry the stable `code`.
- No business rules on the client. Booking status, capacity, permissions and approval state come from the API. The UI may hide actions, but the server decides.
- The Provider Dashboard and Platform Admin Dashboard are independent. Keep separate route trees, shells and feature folders; neither imports the other's features.
- Where code goes:
  - Tokens and primitives: `design_system`.
  - Cross-feature composed widgets: `shared_widgets`.
  - Feature widgets: inside their feature.
  - Pure shared logic: `shared_services`.
  - Shared models: only when two packages genuinely need them.
  - Do not create packages just to match a diagram.

## Networking
- Use `shared_services`' `ApiClient`, which runs on the SDK's `networking`. Keep transport, session and feature logic separate.
- Show messages localized from the problem `code`. Never display raw server text.

## UI workflow (mandatory)
- Use the `flutter-modern-ui` plugin: Study, Brief, Ask, Plan, Build, Verify, Record.
- Read `frontend/DESIGN.md` and the `design_system` barrel before changing UI. Extend the existing system; do not create a competing one.
- Use tokens only (`AppSpacing`, `AppRadius`, `context.appColors`, the text theme). No magic numbers or raw colors in features.
- Data screens implement loading, empty, error and success states.
- Verify with `flutter-ui-verify` (sizes, text scale 1.0/1.3/1.6, light/dark, LTR/RTL, every supported locale). Review screenshots with the `flutter-ui-reviewer` agent and fix findings before reporting done. Update `frontend/DESIGN.md`.
- **No emoji anywhere in the UI**: strings, ARB files, icons, illustrations, notifications.

## Localization and RTL
- Localization runs on the SDK's `localization` package: ARB files in `lib/l10n/intl_<locale>.arb`, generated with `dart run melos run l10n`. Never edit `lib/generated/`.
- Supported today: Arabic (`ar`) and English (`en`, the ARB template). Target locales add Saudi Arabic and Hebrew, and Palestinian Arabic copy must be natural dialect. Add a locale only with its own properly authored translations; never copy or derive one dialect from another. The Arabic fallback policy (P0-OD-11) is open.
- No hard-coded user-facing strings. Use ICU plurals and never concatenate translated fragments.
- Use directional APIs only: `EdgeInsetsDirectional`, `AlignmentDirectional`, `PositionedDirectional`, start/end. Mirror directional icons. Wrap numbers, references and Latin names inside RTL text with bidi isolation.
- Format dates, numbers and currency with `intl` (through `package:localization/exports.dart`) and the active locale.

## Theme
- Light, dark and system modes are user preferences and are persisted.
- Selection logic stays out of widgets.
- Weather and season must never override an explicit user choice. How an adaptive mode interacts with brightness is open (P0-OD-42).

## Firebase
- FCM only. No `firebase_auth`, `cloud_firestore` or `firebase_storage` in new code. The SDK brings some of them in transitively; never import them.

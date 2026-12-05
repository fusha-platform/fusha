import 'package:material_ui/material_ui.dart';

enum AppThemeMode {
  light,
  dark,
  system;

  /// The Flutter [ThemeMode] for this preference.
  ThemeMode get themeMode => switch (this) {
    .light => .light,
    .dark => .dark,
    .system => .system,
  };
}

import 'package:material_ui/material_ui.dart';

enum AppThemeMode {
  light,
  dark,
  system;

  /// The Flutter [ThemeMode] for this preference.
  ThemeMode get themeMode => switch (this) {
    AppThemeMode.light => ThemeMode.light,
    AppThemeMode.dark => ThemeMode.dark,
    AppThemeMode.system => ThemeMode.system,
  };
}

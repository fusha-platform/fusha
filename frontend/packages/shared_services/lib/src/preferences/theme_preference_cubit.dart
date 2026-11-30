import 'package:design_system/design_system.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import 'preference_store.dart';

/// The user's explicit brightness preference: system (default), light or dark.
///
/// Extension point: adaptive weather and season behavior (P0-OD-42) will be added as a
/// separate input to theme resolution. It must never override an explicit choice made here.
final class ThemePreferenceCubit extends Cubit<AppThemeMode> {
  ThemePreferenceCubit(this._store) : super(AppThemeMode.system);

  static const storageKey = 'fusha.preferences.themeMode';

  final PreferenceStore _store;

  /// Restores the saved preference. Keeps the default when nothing valid is stored or the
  /// store is unavailable.
  Future<void> load() async {
    try {
      final stored = await _store.read(storageKey);
      final mode = AppThemeMode.values
          .where((m) => m.name == stored)
          .firstOrNull;
      if (mode != null && !isClosed) emit(mode);
    } on Object {
      // Preferences are a convenience; failing to read them must not block the app.
    }
  }

  Future<void> select(AppThemeMode mode) async {
    emit(mode);
    try {
      await _store.write(storageKey, mode.name);
    } on Object {
      // The in-memory selection still applies for this session.
    }
  }
}

import 'package:flutter/widgets.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import 'preference_store.dart';

/// The application locale, restricted to the locales the app actually ships.
///
/// Each app passes its generated `AppLocalizations.supportedLocales`. A locale becomes
/// selectable only once its own authored translations exist. No dialect is derived from
/// another. The policy for unmatched device locales is open (P0-OD-11), so the app default
/// applies until the user chooses.
final class LocalePreferenceCubit extends Cubit<Locale> {
  LocalePreferenceCubit({
    required this.supportedLocales,
    required Locale defaultLocale,
    required this._store,
  }) : assert(supportedLocales.contains(defaultLocale)),
       super(defaultLocale);

  static const storageKey = 'fusha.preferences.locale';

  final List<Locale> supportedLocales;
  final PreferenceStore _store;

  Future<void> load() async {
    try {
      final stored = await _store.read(storageKey);
      final locale = supportedLocales
          .where((l) => l.toLanguageTag() == stored)
          .firstOrNull;
      if (locale != null && !isClosed) emit(locale);
    } on Object {
      // Keep the default when preferences cannot be read.
    }
  }

  Future<void> select(Locale locale) async {
    if (!supportedLocales.contains(locale)) {
      throw ArgumentError.value(
        locale,
        'locale',
        'is not supported by this application',
      );
    }
    emit(locale);
    try {
      await _store.write(storageKey, locale.toLanguageTag());
    } on Object {
      // The selection still applies for this session.
    }
  }
}

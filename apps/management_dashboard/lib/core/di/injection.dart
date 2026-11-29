import 'package:get_it/get_it.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_services/shared_services.dart';

import '../../l10n/app_localizations.dart';
import '../routing/app_router.dart';

final GetIt getIt = GetIt.instance;

/// The app default until the user chooses (Arabic, the launch-market language).
const Locale defaultAppLocale = Locale('ar');

/// Registers app-wide dependencies.
///
/// Tests pass an [InMemoryPreferenceStore] so they never touch device storage.
void configureDependencies({PreferenceStore? preferenceStore}) {
  if (!getIt.isRegistered<DashboardRouter>()) {
    getIt.registerLazySingleton<DashboardRouter>(DashboardRouter.new);
  }
  if (!getIt.isRegistered<PreferenceStore>()) {
    getIt.registerLazySingleton<PreferenceStore>(
      () => preferenceStore ?? SharedPreferencesStore(),
    );
  }
  if (!getIt.isRegistered<ThemePreferenceCubit>()) {
    getIt.registerLazySingleton<ThemePreferenceCubit>(
      () => ThemePreferenceCubit(getIt<PreferenceStore>()),
      dispose: (cubit) => cubit.close(),
    );
  }
  if (!getIt.isRegistered<LocalePreferenceCubit>()) {
    getIt.registerLazySingleton<LocalePreferenceCubit>(
      () => LocalePreferenceCubit(
        supportedLocales: AppLocalizations.supportedLocales,
        defaultLocale: defaultAppLocale,
        store: getIt<PreferenceStore>(),
      ),
      dispose: (cubit) => cubit.close(),
    );
  }
  if (!getIt.isRegistered<ApiConfig>()) {
    getIt.registerLazySingleton<ApiConfig>(ApiConfig.fromEnvironment);
  }
  if (!getIt.isRegistered<ApiClient>()) {
    // No session layer yet: requests are anonymous until the authentication slice adds an
    // AccessTokenProvider.
    getIt.registerLazySingleton<ApiClient>(
      () => ApiClient(
        config: getIt<ApiConfig>(),
        localeTag: () => getIt<LocalePreferenceCubit>().state.toLanguageTag(),
      ),
    );
  }
}

/// Restores saved preferences before the first frame to avoid a visible theme or locale switch.
Future<void> restorePreferences() async {
  await Future.wait([
    getIt<ThemePreferenceCubit>().load(),
    getIt<LocalePreferenceCubit>().load(),
  ]);
}

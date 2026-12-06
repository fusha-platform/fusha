import 'package:needle/needle.dart';
import 'package:material_ui/material_ui.dart';
import 'package:monitoring/tracker.dart';
import 'package:route_navigator/go_route_navigator.dart';
import 'package:shared_services/shared_services.dart';

import '../../features/home/data/api_home_feed_repository.dart';
import '../../features/home/domain/home_feed.dart';
import '../../features/onboarding/data/preference_onboarding_repository.dart';
import '../../features/onboarding/domain/onboarding_repository.dart';
import '../../generated/l10n.dart';
import '../routing/app_router.dart';

final GetIt getIt = .instance;

/// The app default until the user chooses (Palestinian Arabic, the launch-market language).
const Locale defaultAppLocale = .new('ar', 'PS');

/// Registers app-wide dependencies.
///
/// Tests pass an [InMemoryPreferenceStore] so they never touch device storage.
void configureDependencies({PreferenceStore? preferenceStore}) {
  installMergedMessageLookup();
  if (!getIt.isRegistered<Tracker>()) {
    getIt.registerSingleton<Tracker>(Tracker(const FushaTracking()));
  }
  if (!getIt.isRegistered<GoRouteNavigator>()) {
    getIt.registerLazySingleton<GoRouteNavigator>(
      createAppNavigator,
      dispose: (navigator) => navigator.dispose(),
    );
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
  if (!getIt.isRegistered<SeasonCubit>()) {
    getIt.registerLazySingleton<SeasonCubit>(
      () => SeasonCubit(hemisphere: .north),
      dispose: (c) => c.close(),
    );
  }
  if (!getIt.isRegistered<LocalePreferenceCubit>()) {
    getIt.registerLazySingleton<LocalePreferenceCubit>(
      () => LocalePreferenceCubit(
        supportedLocales: AppLocalizations.delegate.supportedLocales,
        defaultLocale: defaultAppLocale,
        store: getIt<PreferenceStore>(),
      ),
      dispose: (cubit) => cubit.close(),
    );
  }
  if (!getIt.isRegistered<OnboardingRepository>()) {
    getIt.registerLazySingleton<OnboardingRepository>(
      () => PreferenceOnboardingRepository(getIt<PreferenceStore>()),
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
  if (!getIt.isRegistered<HomeFeedRepository>()) {
    getIt.registerLazySingleton<HomeFeedRepository>(
      () => ApiHomeFeedRepository(getIt<ApiClient>()),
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

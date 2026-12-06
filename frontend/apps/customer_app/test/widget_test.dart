import 'package:customer_mobile/app/app.dart';
import 'package:customer_mobile/core/di/injection.dart';
import 'package:customer_mobile/features/home/domain/home_feed.dart';
import 'package:customer_mobile/features/onboarding/data/preference_onboarding_repository.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:localization/generated/l10n.dart';
import 'package:material_ui/material_ui.dart';
import 'package:monitoring/tracker.dart';
import 'package:route_navigator/go_route_navigator.dart';
import 'package:shared_services/shared_services.dart';

class _EmptyFeed implements HomeFeedRepository {
  @override
  Future<HomeFeed> load() async => const HomeFeed();
}

Future<void> startApp(
  WidgetTester tester, {
  Map<String, String> preferences = const {
    PreferenceOnboardingRepository.storageKey: 'true',
  },
}) async {
  tester.platformDispatcher.accessibilityFeaturesTestValue =
      const FakeAccessibilityFeatures(disableAnimations: true);
  addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
  getIt.registerSingleton<HomeFeedRepository>(_EmptyFeed());
  configureDependencies(preferenceStore: InMemoryPreferenceStore(preferences));
  await restorePreferences();
  await tester.pumpWidget(const FushaCustomerApp());
  await tester.pumpAndSettle();
}

void appTest(String name, Future<void> Function(WidgetTester) body) {
  testWidgets(name, (tester) async {
    await body(tester);
    await getIt.reset();
  });
}

void main() {
  setUp(() async {
    await getIt.reset();
  });

  appTest('Customer app starts with the Arabic home screen', (tester) async {
    await startApp(tester);

    expect(find.text('فسحة'), findsOneWidget);
    expect(find.text('اكتشف تجارب جديدة'), findsOneWidget);
    expect(
      Directionality.of(tester.element(find.text('فسحة'))),
      TextDirection.rtl,
    );
  });

  appTest('restores a saved English locale in LTR', (tester) async {
    await startApp(
      tester,
      preferences: {
        PreferenceOnboardingRepository.storageKey: 'true',
        LocalePreferenceCubit.storageKey: 'en',
      },
    );

    expect(find.text('Discover new experiences'), findsOneWidget);
    expect(
      Directionality.of(tester.element(find.text('Fusha'))),
      TextDirection.ltr,
    );
  });

  appTest('applies a saved dark theme preference', (tester) async {
    await startApp(
      tester,
      preferences: {
        PreferenceOnboardingRepository.storageKey: 'true',
        ThemePreferenceCubit.storageKey: 'dark',
      },
    );

    final app = tester.widget<MaterialApp>(find.byType(MaterialApp));
    expect(app.themeMode, ThemeMode.dark);
  });

  appTest('navigation and SDK strings come from the shared SDK', (
    tester,
  ) async {
    await startApp(tester);

    final navigator = getIt<GoRouteNavigator>();
    final app = tester.widget<MaterialApp>(find.byType(MaterialApp));
    expect(app.routerConfig, same(navigator.routerConfig));
    expect(navigator.currentLocation, '/');
    expect(getIt.isRegistered<Tracker>(), isTrue);
    expect(Translate.current.close, 'إغلاق');
  });

  appTest('first launch shows onboarding in RTL, skip lands on home', (
    tester,
  ) async {
    await startApp(tester, preferences: const {});

    expect(getIt<GoRouteNavigator>().currentLocation, '/onboarding');
    expect(find.text('اكتشف اللي حواليك'), findsOneWidget);
    expect(
      Directionality.of(tester.element(find.text('اكتشف اللي حواليك'))),
      TextDirection.rtl,
    );

    await tester.tap(find.text('تخطّي'));
    await tester.pumpAndSettle();

    expect(getIt<GoRouteNavigator>().currentLocation, '/');
    expect(
      await getIt<PreferenceStore>().read(
        PreferenceOnboardingRepository.storageKey,
      ),
      'true',
    );
  });

  appTest('onboarding next walks every scene and Get started completes', (
    tester,
  ) async {
    await startApp(
      tester,
      preferences: {LocalePreferenceCubit.storageKey: 'en'},
    );

    await tester.tap(find.text('Next'));
    await tester.pumpAndSettle();
    expect(find.text('Book with confidence'), findsOneWidget);
    await tester.tap(find.text('Next'));
    await tester.pumpAndSettle();
    expect(find.text('Skip'), findsNothing);

    await tester.tap(find.text('Get started'));
    await tester.pumpAndSettle();
    expect(getIt<GoRouteNavigator>().currentLocation, '/');
  });
}

import 'package:customer_mobile/app/app.dart';
import 'package:customer_mobile/core/di/injection.dart';
import 'package:customer_mobile/features/home/domain/home_feed.dart';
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
  Map<String, String> preferences = const {},
}) async {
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
      preferences: {LocalePreferenceCubit.storageKey: 'en'},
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
      preferences: {ThemePreferenceCubit.storageKey: 'dark'},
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
}

import 'package:flutter_test/flutter_test.dart';
import 'package:localization/generated/l10n.dart';
import 'package:management_dashboard/app/app.dart';
import 'package:management_dashboard/core/di/injection.dart';
import 'package:material_ui/material_ui.dart';
import 'package:monitoring/tracker.dart';
import 'package:route_navigator/go_route_navigator.dart';
import 'package:shared_services/shared_services.dart';

Future<void> startApp(
  WidgetTester tester, {
  Map<String, String> preferences = const {},
}) async {
  configureDependencies(preferenceStore: InMemoryPreferenceStore(preferences));
  await restorePreferences();
  await tester.pumpWidget(const FushaManagementDashboardApp());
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

  appTest('shows the Arabic management dashboard foundation', (tester) async {
    await startApp(tester);

    expect(find.text('إدارة فسحة'), findsOneWidget);
    expect(find.text('مرحبا بك في لوحة إدارة فسحة'), findsOneWidget);
    expect(
      find.text('مساحة موحدة لإدارة خدمات فسحة وعمليات المنصة.'),
      findsOneWidget,
    );
  });

  appTest('restores a saved English locale in LTR', (tester) async {
    await startApp(
      tester,
      preferences: {LocalePreferenceCubit.storageKey: 'en'},
    );

    expect(find.text('Welcome to Fusha Management'), findsOneWidget);
    expect(
      Directionality.of(tester.element(find.text('Fusha Management'))),
      TextDirection.ltr,
    );
  });

  appTest('applies a saved light theme preference', (tester) async {
    await startApp(
      tester,
      preferences: {ThemePreferenceCubit.storageKey: 'light'},
    );

    final app = tester.widget<MaterialApp>(find.byType(MaterialApp));
    expect(app.themeMode, ThemeMode.light);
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

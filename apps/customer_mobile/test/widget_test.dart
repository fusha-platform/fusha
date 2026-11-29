import 'package:customer_mobile/app/app.dart';
import 'package:customer_mobile/core/di/injection.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_services/shared_services.dart';

Future<void> startApp(
  WidgetTester tester, {
  Map<String, String> preferences = const {},
}) async {
  configureDependencies(preferenceStore: InMemoryPreferenceStore(preferences));
  await restorePreferences();
  await tester.pumpWidget(const FushaCustomerApp());
  await tester.pumpAndSettle();
}

void main() {
  setUp(() async {
    await getIt.reset();
  });

  testWidgets('Customer app starts with the Arabic home screen', (
    tester,
  ) async {
    await startApp(tester);

    expect(find.text('فسحة'), findsOneWidget);
    expect(find.text('اكتشف تجارب جديدة'), findsOneWidget);
    expect(
      Directionality.of(tester.element(find.text('فسحة'))),
      TextDirection.rtl,
    );
  });

  testWidgets('restores a saved English locale in LTR', (tester) async {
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

  testWidgets('applies a saved dark theme preference', (tester) async {
    await startApp(
      tester,
      preferences: {ThemePreferenceCubit.storageKey: 'dark'},
    );

    final app = tester.widget<MaterialApp>(find.byType(MaterialApp));
    expect(app.themeMode, ThemeMode.dark);
  });
}

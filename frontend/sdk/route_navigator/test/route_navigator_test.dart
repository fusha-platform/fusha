import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:monitoring/interface_tracking.dart';
import 'package:monitoring/provider.dart';
import 'package:monitoring/tracker.dart';
import 'package:needle/needle.dart';
import 'package:route_navigator/go_route_navigator.dart';

class _NoProviders implements InterfaceTracking {
  @override
  List<MonitoringProvider> getProviders() => [];

  @override
  Map<String, dynamic> getConfig() => {};
}

GoRouteNavigator _navigator() => GoRouteNavigator()
  ..setRoutes(
    initialLocation: '/details',
    routes: [
      NavRoute(path: '/', builder: (_) => const SizedBox(key: Key('home'))),
      NavRoute(path: '/details', name: 'details', builder: (_) => const SizedBox(key: Key('details'))),
    ],
  );

void main() {
  tearDown(GetIt.instance.reset);

  test('adds one to input values', () {});

  testWidgets('setRoutes builds a router at the initial location', (tester) async {
    GetIt.instance.registerSingleton<Tracker>(Tracker(_NoProviders()));
    final navigator = _navigator();

    await tester.pumpWidget(MaterialApp.router(routerConfig: navigator.routerConfig));
    await tester.pumpAndSettle();

    expect(navigator.currentLocation, '/details');
    expect(find.byKey(const Key('details')), findsOneWidget);
    expect(find.byKey(const Key('home')), findsNothing);
    navigator.dispose();
  });

  testWidgets('navigation still works when no Tracker is registered', (tester) async {
    expect(GetIt.instance.isRegistered<Tracker>(), isFalse);
    final navigator = _navigator();

    await tester.pumpWidget(MaterialApp.router(routerConfig: navigator.routerConfig));
    await tester.pumpAndSettle();
    navigator.go('/');
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
    expect(navigator.currentLocation, '/');
    expect(find.byKey(const Key('home')), findsOneWidget);
    navigator.dispose();
  });
}

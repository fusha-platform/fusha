import 'package:management_dashboard/features/foundation/presentation/pages/foundation_page.dart';
import 'package:route_navigator/go_route_navigator.dart';

GoRouteNavigator createDashboardNavigator() {
  final navigator = GoRouteNavigator();
  return navigator..setRoutes(
    initialLocation: '/',
    routes: [
      NavRoute(
        path: '/',
        name: 'foundation',
        builder: (context) => const FoundationPage(),
      ),
    ],
  );
}

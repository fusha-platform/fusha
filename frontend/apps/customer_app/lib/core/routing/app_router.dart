import 'package:route_navigator/go_route_navigator.dart';

import '../../features/home/presentation/pages/home_page.dart';

GoRouteNavigator createAppNavigator() {
  final navigator = GoRouteNavigator();
  return navigator..setRoutes(
    initialLocation: '/',
    routes: [
      NavRoute(path: '/', name: 'home', builder: (context) => const HomePage()),
    ],
  );
}

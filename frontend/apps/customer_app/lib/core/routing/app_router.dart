import 'package:route_navigator/go_route_navigator.dart';

import '../../features/home/presentation/pages/home_page.dart';
import '../../features/onboarding/presentation/pages/onboarding_page.dart';
import '../../features/onboarding/presentation/pages/splash_page.dart';

GoRouteNavigator createAppNavigator() {
  final navigator = GoRouteNavigator();
  return navigator..setRoutes(
    initialLocation: '/splash',
    routes: [
      NavRoute(
        path: '/splash',
        name: 'splash',
        builder: (context) => const SplashPage(),
      ),
      NavRoute(
        path: '/onboarding',
        name: 'onboarding',
        builder: (context) => const OnboardingPage(),
      ),
      NavRoute(path: '/', name: 'home', builder: (context) => const HomePage()),
    ],
  );
}

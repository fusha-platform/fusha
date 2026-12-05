library go_route_navigator;

import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import 'package:route_navigator/go_route_observer.dart';

/// A route declaration that needs no go_router types.
class NavRoute {
  const NavRoute({
    required this.path,
    this.name,
    required this.builder,
  });

  final String path;
  final String? name;
  final Widget Function(BuildContext context) builder;
}

/// A thin imperative wrapper around [GoRouter] that provides easy access
/// to navigation, dialogs, and context without requiring a [BuildContext].
///
/// Register as a singleton in your DI container and access via `sl<GoRouteNavigator>()`.
class GoRouteNavigator {
  GoRouteNavigator({
    GoRouter? router,
    GlobalKey<NavigatorState>? navigatorKey,
  })  : navigatorKey = navigatorKey ?? GlobalKey<NavigatorState>(),
        _router = router;

  final GlobalKey<NavigatorState> navigatorKey;
  GoRouter? _router;

  // ---------------------------------------------------------------------------
  // Setup
  // ---------------------------------------------------------------------------

  /// The underlying [GoRouter] instance.
  GoRouter get router {
    assert(_router != null, 'GoRouteNavigator: router has not been set. Call setRouter() first.');
    return _router!;
  }

  /// Attach the [GoRouter] instance after construction.
  /// Useful when the router is built separately (e.g. with redirects that
  /// depend on DI) and assigned later.
  void setRouter(GoRouter router) => _router = router;

  void setRoutes({
    required List<NavRoute> routes,
    String initialLocation = '/',
  }) {
    _router = GoRouter(
      navigatorKey: navigatorKey,
      observers: [_observer],
      initialLocation: initialLocation,
      routes: [
        for (final route in routes)
          GoRoute(
            path: route.path,
            name: route.name,
            builder: (context, state) => route.builder(context),
          ),
      ],
    );
  }

  RouterConfig<Object> get routerConfig => router;

  void dispose() => _router?.dispose();

  /// A [NavigatorObserver] that tracks all route transitions via [Tracker].
  /// Pass this to [GoRouter.observers].
  GoRouteObserver get observer => _observer;
  final GoRouteObserver _observer = GoRouteObserver();

  // ---------------------------------------------------------------------------
  // Context
  // ---------------------------------------------------------------------------

  /// Current [BuildContext] from the navigator overlay.
  /// Throws if the navigator is not yet mounted.
  BuildContext getContext() {
    final ctx = contextOrNull;
    if (ctx == null) {
      throw FlutterError(
        'GoRouteNavigator: context is not ready yet.\n'
        'Make sure you are calling navigation after the first frame OR '
        'that navigatorKey is attached to GoRouter.',
      );
    }
    return ctx;
  }

  /// Current [BuildContext] from the navigator overlay, or `null` if not yet mounted.
  BuildContext? get contextOrNull =>
      _router?.routerDelegate.navigatorKey.currentState?.overlay?.context ?? navigatorKey.currentState?.overlay?.context;

  /// Waits until the navigator is mounted and returns the [BuildContext].
  /// Useful for code that runs before the first frame (e.g. BLoC init, deep linking).
  Future<BuildContext> waitForContext() async {
    if (contextOrNull != null) return getContext();
    // Wait for the next frame where the navigator overlay should be ready.
    await Future.doWhile(() async {
      await WidgetsBinding.instance.endOfFrame;
      return contextOrNull == null;
    });
    return getContext();
  }

  /// Whether the navigator is mounted and the context is available.
  bool get isMounted => contextOrNull != null;

  // ---------------------------------------------------------------------------
  // Navigation — GoRouter (declarative)
  // ---------------------------------------------------------------------------

  /// Navigate to a route, replacing the entire navigation stack.
  void go(String location, {Object? extra}) {
    router.go(location, extra: extra);
  }

  /// Push a route onto the stack.
  Future<T?> push<T extends Object?>(String location, {Object? extra}) {
    return router.push<T>(location, extra: extra);
  }

  /// Replace the current route.
  void pushReplacement(String location, {Object? extra}) {
    router.pushReplacement(location, extra: extra);
  }

  /// Whether the router can pop the current route.
  bool canPop() => router.canPop();

  /// Pop the top-most route, or do nothing when there is nothing to pop.
  ///
  /// [GoRouter.pop] throws in that case, and a stale pop — a double tap, a
  /// route already dismissed — should not take the app down.
  void pop<T extends Object?>([T? result]) {
    if (!canPop()) return;
    router.pop(result);
  }

  // ---------------------------------------------------------------------------
  // Navigation — Navigator (imperative, for dialogs / widgets)
  // ---------------------------------------------------------------------------

  /// Push an arbitrary widget onto the Navigator stack (no route name needed).
  Future<T?> pushWidget<T extends Object?>(Widget page) {
    return navigatorKey.currentState!.push<T>(
      MaterialPageRoute(builder: (_) => page),
    );
  }

  // ---------------------------------------------------------------------------
  // Dialogs & Bottom Sheets
  // ---------------------------------------------------------------------------

  /// Show a dialog using the navigator's context.
  ///
  /// Works from anywhere — services, BLoCs, callbacks — without a
  /// [BuildContext].
  Future<T?> showAppDialog<T>({
    required Widget Function(BuildContext) builder,
    bool barrierDismissible = true,
    Color? barrierColor,
    bool useSafeArea = true,
  }) {
    return showDialog<T>(
      context: getContext(),
      barrierDismissible: barrierDismissible,
      barrierColor: barrierColor ?? Colors.black54,
      useSafeArea: useSafeArea,
      builder: builder,
    );
  }

  /// Show a modal bottom sheet using the navigator's context.
  Future<T?> showAppBottomSheet<T>({
    required Widget Function(BuildContext) builder,
    bool isDismissible = true,
    bool isScrollControlled = false,
    Color? backgroundColor,
  }) {
    return showModalBottomSheet<T>(
      context: getContext(),
      isDismissible: isDismissible,
      isScrollControlled: isScrollControlled,
      backgroundColor: backgroundColor,
      builder: builder,
    );
  }

  // ---------------------------------------------------------------------------
  // Location utilities
  // ---------------------------------------------------------------------------

  /// The current route URI as a string (e.g. `/protest?id=1`).
  String get currentLocation {
    try {
      if (router.routerDelegate.currentConfiguration.isEmpty) return '/';
      final lastMatch = router.routerDelegate.currentConfiguration.last;
      final matchList = lastMatch is ImperativeRouteMatch ? lastMatch.matches : router.routerDelegate.currentConfiguration;
      return matchList.uri.toString();
    } catch (_) {
      return '';
    }
  }

  /// The current route URI parsed as a [Uri].
  Uri get currentUri => Uri.parse(currentLocation);

  /// The current route's full declared path (without query params).
  String get currentFullPath {
    try {
      final lastMatch = router.routerDelegate.currentConfiguration.last;
      final matchList = lastMatch is ImperativeRouteMatch ? lastMatch.matches : router.routerDelegate.currentConfiguration;
      return matchList.fullPath;
    } catch (_) {
      return '';
    }
  }
}

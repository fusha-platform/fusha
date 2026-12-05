import 'package:material_ui/material_ui.dart';
import 'package:monitoring/models/base_event.dart';
import 'package:monitoring/tracker.dart';
import 'package:needle/needle.dart';

final GetIt _sl = GetIt.instance;

/// A [NavigatorObserver] for GoRouter that tracks all route transitions
/// (push, pop, replace, remove) — not just [PageRoute] subclasses.
///
/// Tracks duration spent on each screen and reports via [Tracker].
class GoRouteObserver extends NavigatorObserver {
  late DateTime _startTime;

  DateTime _now() => DateTime.now();

  GoRouteObserver() {
    _startTime = _now();
  }

  @override
  void didPush(Route<dynamic> route, Route<dynamic>? previousRoute) {
    super.didPush(route, previousRoute);
    _track(route, previousRoute, 'push');
  }

  @override
  void didPop(Route<dynamic> route, Route<dynamic>? previousRoute) {
    super.didPop(route, previousRoute);
    // On pop, we're navigating *back* to previousRoute
    _track(previousRoute, route, 'pop');
  }

  @override
  void didReplace({Route<dynamic>? newRoute, Route<dynamic>? oldRoute}) {
    super.didReplace(newRoute: newRoute, oldRoute: oldRoute);
    _track(newRoute, oldRoute, 'replace');
  }

  @override
  void didRemove(Route<dynamic> route, Route<dynamic>? previousRoute) {
    super.didRemove(route, previousRoute);
    _track(previousRoute, route, 'remove');
  }

  void _track(Route<dynamic>? toRoute, Route<dynamic>? fromRoute, String action) {
    if (!_sl.isRegistered<Tracker>()) return;

    final duration = _now().difference(_startTime).inSeconds;

    _sl<Tracker>().track(BaseEvent(
      name: 'route_navigation',
      params: {
        'duration': duration,
        'from_screen': _routeName(fromRoute),
        'to_screen': _routeName(toRoute),
        'action': action,
      },
    ));

    _startTime = _now();
  }

  /// Extract a meaningful name from any route type.
  String _routeName(Route<dynamic>? route) {
    if (route == null) return 'unknown';

    // Named route
    final name = route.settings.name;
    if (name != null && name.isNotEmpty && name != '/') return name;

    // Fallback to runtime type
    return route.runtimeType.toString();
  }
}

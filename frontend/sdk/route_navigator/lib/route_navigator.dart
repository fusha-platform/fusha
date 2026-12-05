library route_navigator;

import 'package:material_ui/material_ui.dart';
import 'package:route_navigator/extensions.dart';

class RouteNavigator {
  final GlobalKey<NavigatorState> navigatorKey = GlobalKey<NavigatorState>();

  @optionalTypeArgs
  Future<T?> pushScreen<T extends Object>(
    String routeName, {
    Object? arguments,
    GlobalKey<NavigatorState>? key,
  }) {
    dynamic response = (key ?? navigatorKey).currentState!.pushNamed(
          routeName,
          arguments: arguments,
        );
    return response;
  }

  @optionalTypeArgs
  Future<T?> pushWidget<T extends Object>(
    Widget page, {
    GlobalKey<NavigatorState>? key,
  }) {
    return (key ?? navigatorKey).currentState!.push(
          MaterialPageRoute(builder: (_) => page),
        );
  }

  @optionalTypeArgs
  Future<bool> pop<T extends Object>({
    GlobalKey<NavigatorState>? key,
    T? result,
  }) async {
    return await (key ?? navigatorKey).currentState!.maybePop(result);
  }

  @optionalTypeArgs
  Future<T?> pushReplacementScreen<T extends Object, TO extends Object>(
    String routeName, {
    TO? result,
    Object? arguments,
    GlobalKey<NavigatorState>? key,
  }) {
    dynamic response = (key ?? navigatorKey).currentState!.pushReplacementNamed(
          routeName,
          arguments: arguments,
          result: result,
        );
    return response;
  }

  @optionalTypeArgs
  Future<T?> pushAndPopReplacementScreen<T extends Object, TO extends Object>(
    String routeName, {
    TO? result,
    Object? arguments,
    GlobalKey<NavigatorState>? key,
  }) {
    dynamic response = (key ?? navigatorKey).currentState!.pushNamedAndRemoveUntil(
          routeName,
          (route) => false,
          arguments: arguments,
        );
    return response;
  }

  void popUntil(
    String routeName, {
    GlobalKey<NavigatorState>? key,
  }) {
    (key ?? navigatorKey).currentState!.popUntil(ModalRoute.withName(routeName));
  }

  @optionalTypeArgs
  Future<T?> pushAndRemoveUntil<T extends Object>({
    required String newRouteName,
    required String untilRouteName,
    Object? arguments,
    GlobalKey<NavigatorState>? key,
  }) {
    dynamic response = (key ?? navigatorKey).currentState!.pushNamedAndRemoveUntil(
          newRouteName,
          (route) => route.settings.name == untilRouteName,
          arguments: arguments,
        );
    return response;
  }

  BuildContext getContext() {
    return navigatorKey.currentState!.overlay!.context;
  }

  bool get isMounted => navigatorKey.currentState?.overlay?.context != null;

  bool isRouteExists(NavigatorState? navigatorState, String routeName) {
    final List<Page>? routes = navigatorState?.widget.pages;

    if (routes != null) {
      for (final Page route in routes) {
        if (route.name == routeName) {
          return true;
        }
      }
    }

    return false;
  }

  // parent also the current screen name
  String? getParentName({bool isParent = false}) {
    return navigatorKey.currentState?.getParentName(isParent: isParent);
  }
}

import 'package:material_ui/material_ui.dart';

extension NavigatorStateExtension on NavigatorState {
  String getParentName({bool isParent = false}) {
    late Route newRoute;

    popUntil((route) {
      newRoute = route;

      isParent = !isParent;

      return true;
    });

    if (isParent) {
      getParentName(isParent: isParent);
    }

    return newRoute.settings.name ?? '';
  }
}

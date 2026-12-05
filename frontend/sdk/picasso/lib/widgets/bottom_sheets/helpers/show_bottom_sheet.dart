import 'package:material_ui/material_ui.dart';
import 'package:route_navigator/go_route_navigator.dart';
import 'package:route_navigator/route_navigator.dart';

import '../../../di/injection_container.dart';

BuildContext _getContext() {
  if (sl.isRegistered<RouteNavigator>()) return sl<RouteNavigator>().getContext();
  return sl<GoRouteNavigator>().getContext();
}

Future<T?> showCBottomSheet<T>({
  required Function(BuildContext) child,
  bool? isDismissible,
  bool useRootNavigator = false,
  bool? enableDrag,
}) async {
  return await showModalBottomSheet<T>(
    backgroundColor: Colors.transparent,
    isScrollControlled: true,
    isDismissible: isDismissible ?? true,
    // Barrier taps and drag-to-close are separate gestures: a sheet that must
    // not be dismissed accidentally has to switch off both.
    enableDrag: enableDrag ?? true,
    useRootNavigator: useRootNavigator,
    context: _getContext(),
    builder: (context) {
      return Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
        child: child(context),
      );
    },
  );
}

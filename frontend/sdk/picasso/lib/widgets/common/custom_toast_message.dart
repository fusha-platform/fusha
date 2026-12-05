import 'package:material_ui/material_ui.dart';
import 'package:fluttertoast/fluttertoast.dart';
import 'package:route_navigator/route_navigator.dart';

import '../../di/injection_container.dart';
import '../../models/config.dart';

class CustomToastMessage {
  static Future<bool> showToastMessage({
    required String message,
    ToastGravity gravity = ToastGravity.CENTER,
    double? fontSize = 15,
    Color? backgroundColor,
    Color? textColor,
    Toast? toastLength,
  }) async {
    // A cancelled request's failure has no message; the caller cancelled it, so there is nothing to tell.
    if (message.isEmpty) return false;

    try {
      if (sl<RouteNavigator>().getContext().mounted) {
        return await Fluttertoast.showToast(
              msg: message,
              toastLength: toastLength ?? Toast.LENGTH_LONG,
              gravity: gravity,
              fontSize: fontSize,
              backgroundColor: backgroundColor ?? sl<Config>().theme!.customerColor,
              textColor: textColor ?? sl<Config>().theme!.white0,
            ) ??
            false;
      }
    } catch (_) {
      return false;
    }
    return false;
  }
}

import 'package:material_ui/material_ui.dart';

import '../helpers/show_bottom_sheet.dart';
import 'notched_bottom_sheet.dart';

Future<T?> showNotchedBottomSheet<T>({
  required Widget image,
  Widget? title,
  required Function(BuildContext) child,
  Alignment notchAlignment = Alignment.center,
  bool useRootNavigator = false,
}) async {
  return showCBottomSheet<T>(
    useRootNavigator: useRootNavigator,
    child: (context) => NotchedBottomSheet(
      image: image,
      title: title,
      notchAlignment: notchAlignment,
      child: child(context),
    ),
  );
}

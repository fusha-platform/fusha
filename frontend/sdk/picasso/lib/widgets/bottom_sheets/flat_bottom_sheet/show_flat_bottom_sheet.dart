import 'package:material_ui/material_ui.dart';
import '../helpers/show_bottom_sheet.dart';
import 'flat_bottom_sheet.dart';

Future<T?> showFlatBottomSheet<T>({
  required Widget child,
  bool? isDismissible,
  String? title,
  TextStyle? titleStyle,
  EdgeInsets? maxOpenBottom,
  EdgeInsetsGeometry? headerPadding,
  double? headerContentGap,
  void Function()? onTapCancle,
}) async {
  return await showCBottomSheet<T>(
    isDismissible: isDismissible,
    child: (_) => SingleChildScrollView(
      child: FlatBottomSheet(
        contentWidget: child,
        title: title,
        titleStyle: titleStyle,
        maxOpenBottom: maxOpenBottom,
        headerPadding: headerPadding,
        headerContentGap: headerContentGap,
        onTapCancle: onTapCancle,
      ),
    ),
  );
}

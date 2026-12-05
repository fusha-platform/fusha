import 'package:material_ui/material_ui.dart';

List<Widget> widgetsSeparator({
  required List<Widget> widgets,
  required Widget separator,
}) {
  List<Widget> result = List<Widget>.from(widgets);

  if (result.length > 1) {
    for (int i = 0; i < result.length - 1; i++) {
      if (i % 2 == 0) {
        result.insert(i + 1, separator);
      }
    }
  }

  return result;
}

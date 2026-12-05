import 'package:material_ui/material_ui.dart';

import '../../models/text_styles.dart';

/// [onPressed] runs after the dialog has closed itself, so a handler that
/// navigates does not race the closing route.
Future<void> dialogWithButton({
  required BuildContext context,
  required String title,
  required String body,
  required String buttonTitle,
  void Function()? onPressed,
  bool barrierDismissible = false,
}) async {
  return showDialog<void>(
    context: context,
    barrierDismissible: barrierDismissible,
    builder: (BuildContext dialogContext) {
      return AlertDialog(
        title: SelectableText(
          title,
          textAlign: TextAlign.center,
          style: t7w500,
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Center(
              child: SelectableText(
                body,
                style: t7w500,
                textAlign: TextAlign.center,
                // maxLines: 10,
              ),
            ),
            const SizedBox(
              height: 20,
            ),
          ],
        ),
        actions: <Widget>[
          TextButton(
            // The dialog pops its own route: a router-level pop takes whatever
            // is on top, which is not necessarily this one.
            onPressed: () {
              Navigator.of(dialogContext).pop();
              onPressed?.call();
            },
            child: Text(
              buttonTitle,
              style: t8w500,
            ),
          ),
        ],
      );
    },
  );
}

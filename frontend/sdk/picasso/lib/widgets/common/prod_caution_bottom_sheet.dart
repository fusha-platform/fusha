import 'package:material_ui/material_ui.dart';
import 'package:localization/generated/l10n.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/extensions.dart';
import 'package:picasso/models/text_styles.dart';
import 'package:picasso/widgets/bottom_sheets/notched_bottom_sheet/show_notched_bottom_sheet.dart';
import 'package:picasso/widgets/common/customer_themed_button.dart';
import 'package:route_navigator/route_navigator.dart';

import '../../di/injection_container.dart';

Future<bool?> hotkeyBottomSheet() async {
  const Duration secondsToAllow = Duration(seconds: 4);

  return showNotchedBottomSheet<bool>(
    title: Text(Translate.current.alert, style: t7w500),
    image: Icon(
      Icons.info_outline,
      color: sl<Config>().theme!.red1,
      size: 30,
    ),
    child: (context) => Padding(
      padding: EdgeInsets.only(
        left: 24,
        right: 24,
        bottom: sl<RouteNavigator>().getContext().defaultBottomPadding(minimum: 24),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(Translate.current.hotkey_alert),
          const SizedBox(height: 24),
          TweenAnimationBuilder<Duration>(
            duration: secondsToAllow,
            tween: Tween(
              begin: secondsToAllow,
              end: Duration.zero,
            ),
            builder: (BuildContext context, Duration value, Widget? child) {
              return CustomerThemedButton(
                onPressed: value.inSeconds != 0
                    ? null
                    : () async {
                        await sl<RouteNavigator>().pop(result: true);
                      },
                child: Text.rich(
                  TextSpan(
                    text: Translate.current.proceed,
                    children: value.inSeconds == 0
                        ? []
                        : [
                            const TextSpan(text: ' in '),
                            TextSpan(text: value.inSeconds.toString()),
                          ],
                  ),
                  style: t7w500.copyWith(
                    color: sl<Config>().theme!.disabledStateButtonContentColor(isDisabled: false),
                  ),
                ),
              );
            },
          ),
        ],
      ),
    ),
  );
}

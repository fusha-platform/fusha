import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:monitoring/models/base_event.dart';
import 'package:monitoring/tracker.dart';
import 'package:picasso/models/config.dart';

import '../../di/injection_container.dart';
import '../../utils/gradients.dart';
import 'prod_caution_bottom_sheet.dart';

class GeneralButton extends StatelessWidget {
  final VoidCallback? onPressed;
  final Widget child;
  final double height;
  final double? width;
  final BorderRadius? radius;
  final double elevation;
  final Color? bgColor;
  final Alignment gradientBegin;
  final Alignment gradientEnd;
  final List<Color>? gradientColors;
  final Color? borderColor;
  final BaseEvent? event;
  final bool isHotKey;

  const GeneralButton({
    super.key,
    required this.onPressed,
    required this.child,
    this.height = 48,
    this.width,
    this.radius,
    this.elevation = 8,
    this.bgColor,
    this.gradientBegin = Alignment.bottomLeft,
    this.gradientEnd = Alignment.topRight,
    this.gradientColors,
    this.borderColor,
    this.event,
    this.isHotKey = false,
  });

  @override
  Widget build(BuildContext context) {
    Color mBGColor = onPressed == null ? sl<Config>().theme!.grey1 : bgColor ?? sl<Config>().theme!.customerColor;

    BorderRadius mRadius = radius ?? BorderRadius.circular(12);

    List<Color>? mGradientColors = onPressed == null ? Gradients.grey : gradientColors;

    return Material(
      color: mGradientColors != null ? sl<Config>().theme!.grey1 : mBGColor,
      shape: RoundedRectangleBorder(
        borderRadius: mRadius,
        side: BorderSide(color: mGradientColors != null ? borderColor ?? sl<Config>().theme!.grey1 : borderColor ?? mBGColor),
      ),
      elevation: elevation,
      child: Container(
        decoration: BoxDecoration(
          borderRadius: mRadius,
          gradient: gradientColors == null
              ? null
              : LinearGradient(
                  begin: gradientBegin,
                  end: gradientEnd,
                  colors: mGradientColors!,
                ),
        ),
        child: Material(
          type: MaterialType.transparency,
          borderRadius: mRadius,
          child: SizedBox(
            height: height,
            width: width,
            child: InkWell(
              onTap: onPressed == null
                  ? null
                  : () async {
                      bool runningProdDebug = sl<Config>().isProd && !kReleaseMode;

                      if (runningProdDebug && isHotKey) {
                        bool canContinue = await hotkeyBottomSheet() ?? false;

                        if (canContinue) {
                          onPressHandler();
                        }
                      } else {
                        onPressHandler();
                      }
                    },
              borderRadius: mRadius,
              child: Center(child: child),
            ),
          ),
        ),
      ),
    );
  }

  void onPressHandler() {
    onPressed!();
    if (event != null) {
      sl<Tracker>().track(event!);
    }
  }
}

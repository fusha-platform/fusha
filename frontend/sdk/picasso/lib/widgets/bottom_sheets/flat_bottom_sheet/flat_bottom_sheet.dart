import 'package:material_ui/material_ui.dart';
import 'package:picasso/generated/l10n.dart';
import 'package:picasso/models/text_styles.dart';
import 'package:route_navigator/go_route_navigator.dart';
import 'package:route_navigator/route_navigator.dart';

import '../../../di/injection_container.dart';
import '../../../models/config.dart';

BuildContext _getContext() {
  if (sl.isRegistered<RouteNavigator>()) return sl<RouteNavigator>().getContext();
  return sl<GoRouteNavigator>().getContext();
}

class FlatBottomSheet extends StatefulWidget {
  final Widget contentWidget;
  final String? title;
  final TextStyle? titleStyle;
  final EdgeInsets? maxOpenBottom;
  final EdgeInsetsGeometry? headerPadding;
  final double? headerContentGap;
  final void Function()? onTapCancle;

  const FlatBottomSheet({
    super.key,
    required this.contentWidget,
    this.title,
    this.titleStyle,
    this.maxOpenBottom,
    this.headerPadding,
    this.headerContentGap,
    this.onTapCancle,
  });

  @override
  State<FlatBottomSheet> createState() => _FlatBottomSheetState();
}

class _FlatBottomSheetState extends State<FlatBottomSheet> {
  @override
  Widget build(BuildContext context) {
    return SafeArea(
      minimum: widget.maxOpenBottom ??
          EdgeInsets.only(
            top: 60,
            bottom: MediaQuery.of(context).padding.bottom + 15,
          ),
      child: Material(
        color: Theme.of(context).brightness == Brightness.dark
            ? const Color.fromARGB(255, 19, 19, 19)
            : sl<Config>().theme!.superWhite,
        borderRadius: const BorderRadius.vertical(
          top: Radius.circular(16),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Padding(
              padding: widget.headerPadding ?? const EdgeInsets.only(left: 12, right: 12, top: 22),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  if (widget.title != null || (widget.title?.isNotEmpty ?? false))
                    Text(
                      widget.title ?? '',
                      style: widget.titleStyle ??
                          t6w900.copyWith(
                            color: sl<Config>().theme!.customerColor,
                          ),
                    ),
                  InkWell(
                    onTap: widget.onTapCancle ?? () => _getContext(),
                    borderRadius: BorderRadius.circular(100),
                    child: Padding(
                      padding: const EdgeInsets.all(12.0),
                      child: Text(
                        PicassoL10n.current.cancel,
                        style: TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w900,
                          color: sl<Config>().theme!.lightBlueSky,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(height: widget.headerContentGap ?? 16),
            widget.contentWidget,
          ],
        ),
      ),
    );
  }
}

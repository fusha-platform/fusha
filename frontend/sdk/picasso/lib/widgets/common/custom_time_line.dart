import 'package:material_ui/material_ui.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';
import 'package:timeline_tile/timeline_tile.dart';

class CustomTimeLine extends StatelessWidget {
  final Widget startChild;
  final Widget endChild;
  final Color? indecatorColor;
  final double? hight;
  final double? indicatorXY;
  final double? lineXY;
  final bool? isFirst;
  final bool? isLast;
  final TimelineAxis? axis;
  final TimelineAlign? alignment;
  final Widget? customeIndecator;
  final LineStyle? beforeLineStyle;
  final LineStyle? afterLineStyle;

  const CustomTimeLine({
    super.key,
    required this.startChild,
    required this.endChild,
    this.indecatorColor,
    this.hight,
    this.indicatorXY,
    this.lineXY,
    this.isFirst,
    this.isLast,
    this.axis,
    this.alignment,
    this.customeIndecator,
    this.afterLineStyle,
    this.beforeLineStyle,
  });

  @override
  Widget build(BuildContext context) {
    return TimelineTile(
      axis: axis ?? TimelineAxis.vertical,
      alignment: alignment ?? TimelineAlign.manual,
      lineXY: lineXY ?? 0.5,
      isFirst: isFirst ?? false,
      isLast: isLast ?? false,
      afterLineStyle: afterLineStyle ??
          LineStyle(
            color: sl<Config>().theme!.grey4,
            thickness: 2,
          ),
      beforeLineStyle: beforeLineStyle ??
          LineStyle(
            color: sl<Config>().theme!.grey4,
            thickness: 2,
          ),
      indicatorStyle: IndicatorStyle(
        color: indecatorColor ?? sl<Config>().theme!.grey4,
        height: hight ?? 20,
        drawGap: false,
        indicatorXY: indicatorXY ?? 0.5,
        indicator: customeIndecator,
        padding: const EdgeInsets.all(0),
      ),
      endChild: endChild,
      startChild: startChild,
    );
  }
}

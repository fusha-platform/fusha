import 'package:material_ui/material_ui.dart';
import 'package:picasso/utils/gradients.dart';
import 'package:picasso/widgets/maps/drop_off_painter_marker.dart';

import '../../di/injection_container.dart';
import '../../models/config.dart';
import '../../models/text_styles.dart';
import '../../utils/widgets_separator.dart';
import 'driver_truck_painter_marker.dart';
import 'pick_up_painter_marker.dart';

class DefaultPinWidget extends StatelessWidget {
  final List<String> locationInfo;
  final String markerType;

  const DefaultPinWidget({
    super.key,
    this.locationInfo = const [],
    this.markerType = 'driver',
  });
  @override
  Widget build(BuildContext context) {
    Widget locationInfoWindow = const SizedBox(width: 100);

    Map<String, Widget> markerPaintedMap = {
      'driver': Transform.scale(
        scale: 0.6,
        child: CustomPaint(
          size: const Size(30, 50),
          painter: DriverTruckPainterMarker(),
        ),
      ),
      'pick_up': Transform.scale(
        scale: 0.2,
        child: CustomPaint(
          size: const Size(100, 100),
          painter: PickUpPinterMarker(),
        ),
      ),
      'drop_off': Transform.scale(
        scale: 0.17,
        child: CustomPaint(
          size: const Size(10, 90),
          painter: DropOffPainterMarker(),
        ),
      ),
      '': customerDefualtPin(),
    };

    if (locationInfo.isNotEmpty) {
      locationInfoWindow = Container(
        width: 100,
        padding: const EdgeInsets.all(6),
        decoration: ShapeDecoration(
          color: sl<Config>().theme!.grey3,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(6),
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: widgetsSeparator(
            separator: VerticalDivider(
              indent: 16,
              endIndent: 16,
              width: 0,
              color: sl<Config>().theme!.grey6,
            ),
            widgets: locationInfo
                .map((info) => Text(
                      info,
                      style: t8w600.copyWith(color: sl<Config>().theme!.white1),
                      textAlign: TextAlign.center,
                    ))
                .toList(),
          ),
        ),
      );
    }

    return Row(
      children: [
        const SizedBox(width: 100 - (23 / 2)),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            locationInfoWindow,
            // const SizedBox(height: 6),
            markerPaintedMap[markerType] ?? customerDefualtPin(),
          ],
        ),
        const SizedBox(width: 23 / 2),
      ],
    );
  }
}

Widget customerDefualtPin() {
  // Like this 📍📍📍
  return IntrinsicWidth(
    child: IntrinsicHeight(
      child: Stack(
        children: [
          Container(
            margin: const EdgeInsets.only(
              top: 12,
              left: (23 / 2) - 1,
              bottom: 3.5 / 2,
            ),
            height: 20,
            width: 2,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(23),
              color: sl<Config>().theme!.black,
            ),
          ),
          Container(
            height: 23,
            width: 23,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(23),
              gradient: LinearGradient(
                colors: Gradients.customer,
              ),
            ),
          ),
          Align(
            alignment: Alignment.bottomCenter,
            child: Container(
              height: 3.5,
              width: 17.5,
              decoration: BoxDecoration(
                borderRadius: const BorderRadius.all(Radius.elliptical(17.5 / 2, 3.5 / 2)),
                color: sl<Config>().theme!.superBlack.withValues(alpha: 0.48),
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:monitoring/models/tracked_event.dart';
import 'package:monitoring/tracker.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/text_styles.dart';
import 'package:picasso/utils/images_linker.dart';
import 'package:picasso/widgets/common/flux_image.dart';
import 'package:picasso/widgets/maps/exports.dart';
import 'package:url_launcher/url_launcher.dart';

import '../common/general_button.dart';

class GoogleMapsAppButton extends StatelessWidget {
  final LatLng originPosition, destPosition;
  final String? buttonTitle;
  final Color? borderColor;
  final Color? bgColor;
  final double? hight;
  final double? width;
  final TextStyle? textStyle;

  const GoogleMapsAppButton({
    super.key,
    required this.originPosition,
    required this.destPosition,
    this.buttonTitle,
    this.borderColor,
    this.bgColor,
    this.hight,
    this.width,
    this.textStyle,
  });

  @override
  Widget build(BuildContext context) {
    return GeneralButton(
      bgColor: bgColor ?? sl<Config>().theme!.superWhite,
      height: hight ?? 48,
      width: width ?? 48,
      borderColor: borderColor,
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        spacing: 10,
        children: [
          FluxImage(
            image: ImagesLinker.instance.googleMapsIcon,
            height: 24,
            width: 16,
          ),
          if (buttonTitle != null) ...[
            Text(
              buttonTitle!,
              style: textStyle ?? t7w500,
            ),
          ],
        ],
      ),
      onPressed: () {
        String? origin;
        String? destination;
        bool canLaunchURL = false;
        String? url;

        runZonedGuarded(
          () async {
            origin = '${originPosition.latitude},${originPosition.longitude}';

            destination = '${destPosition.latitude},${destPosition.longitude}';

            url =
                'https://www.google.com/maps/dir/?api=1&origin=$origin&destination=$destination&travelmode=driving&dir_action=navigate';

            canLaunchURL = await launchUrl(
              Uri.parse(url!),
              mode: LaunchMode.externalApplication,
            );

            sl<Tracker>().track(
              OpenGoogleMapsTracker(
                success: true,
                origin: origin,
                destination: destination,
                url: url,
                canLaunchURL: canLaunchURL,
              ),
            );
          },
          (error, stack) {
            sl<Tracker>().track(
              OpenGoogleMapsTracker(
                success: false,
                origin: origin,
                destination: destination,
                url: url,
                canLaunchURL: canLaunchURL,
                error: error.toString(),
                stackTrace: stack.toString(),
              ),
            );
          },
        );
      },
    );
  }
}

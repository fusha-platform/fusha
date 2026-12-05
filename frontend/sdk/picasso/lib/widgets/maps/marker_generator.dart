// import 'dart:typed_data';

import 'package:material_ui/material_ui.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';

// import '../../helpers/widget_to_image.dart';
// import 'default_pin_widget.dart';

Future<Marker> customMarker({
  required BuildContext context,
  required String id,
  required LatLng latLng,
  List<String?> locationInfo = const [],
  Widget? icon,
  double rotation = 0,
  VoidCallback? onTap,
  InfoWindow? infoWindow,
  String? markerType,
}) async {
  // Uint8List? mIcon = await createImageFromWidget(
  //   context: context,
  //   widget: icon ??
  //       DefaultPinWidget(
  //         locationInfo: List<String>.from(locationInfo.where((element) => element != null).toList()),
  //         markerType: markerType,
  //       ),
  // );

  final Marker marker = Marker(
    // icon: BitmapDescriptor.fromBytes(mIcon!),
    markerId: MarkerId(id),
    position: latLng,
    rotation: rotation,
    infoWindow: infoWindow ?? InfoWindow.noText,
    onTap: onTap,
    consumeTapEvents: true,
  );

  return marker;
}

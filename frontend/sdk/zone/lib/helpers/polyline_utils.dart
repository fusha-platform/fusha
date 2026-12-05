import 'package:picasso/widgets/maps/exports.dart';
import 'package:polyline_codec/polyline_codec.dart';

class PolylineUtils {
  String encode({required List<LatLng> coordinates}) {
    return PolylineCodec.encode(coordinates.map((e) => [e.latitude, e.longitude]).toList());
  }

  List<LatLng> decode({required String polyline}) {
    return PolylineCodec.decode(polyline)
        .map((e) => LatLng(
              e.first.toDouble(),
              e.last.toDouble(),
            ))
        .toList();
  }
}

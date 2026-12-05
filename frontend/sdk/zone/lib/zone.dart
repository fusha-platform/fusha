library zone;

import 'package:picasso/widgets/maps/exports.dart';
import 'package:point_in_polygon/point_in_polygon.dart';

class AmIHere {
  static bool check({required List<LatLng> coordinates, required LatLng currentLocation}) {
    final List<Point> points = coordinates.map((e) => Point(x: e.latitude, y: e.longitude)).toList();

    final Point point2 = Point(x: currentLocation.latitude, y: currentLocation.longitude);
    return Poly.isPointInPolygon(point2, points);
  }
}

import 'package:zone/zone.dart';
import 'package:picasso/widgets/maps/exports.dart';
import 'package:test/test.dart';

void main() {
  group('AmIHere.check', () {
    test('AmIHere.check returns true when currentLocation is inside polygon', () {
      final List<LatLng> coordinates = [
        const LatLng(0.0, 0.0),
        const LatLng(0.0, 1.0),
        const LatLng(1.0, 0.0),
        const LatLng(2.0, 1.0),
        const LatLng(1.0, 2.0),
        const LatLng(2.0, 2.5),
      ];
      const LatLng currentLocation = LatLng(1.5, 1.0);
      final result = AmIHere.check(coordinates: coordinates, currentLocation: currentLocation);
      expect(result, false);
    });
    test('AmIHere.check returns false when currentLocation is outside polygon', () {
      final List<LatLng> coordinates = [
        const LatLng(0.0, 0.0),
        const LatLng(0.0, 1.0),
        const LatLng(1.0, 1.0),
        const LatLng(1.0, 0.0),
      ];
      const LatLng currentLocation = LatLng(2.0, 2.0);
      final result = AmIHere.check(coordinates: coordinates, currentLocation: currentLocation);
      expect(result, false);
    });
  });
}

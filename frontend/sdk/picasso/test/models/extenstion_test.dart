import 'package:flutter_test/flutter_test.dart';
import 'package:picasso/models/extensions.dart';

void main() {
  test('Formatting price with trailing zeros after the decimal point', () {
    expect('5000.0000'.formatPrice(), '5000');
    expect('1234.0000'.formatPrice(), '1234');
    expect('789.0000'.formatPrice(), '789');
  });

  test('Formatting price with two digits after the decimal point', () {
    expect('1234.5678'.formatPrice(), '1234.57');
    expect('123.4'.formatPrice(), '123.40');
  });

  test('Formatting price without any changes', () {
    expect('500'.formatPrice(), '500');
    expect('123'.formatPrice(), '123');
    expect('789'.formatPrice(), '789');
  });
}

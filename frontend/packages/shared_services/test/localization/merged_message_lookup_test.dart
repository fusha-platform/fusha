import 'package:flutter_test/flutter_test.dart';
import 'package:localization/exports.dart' show MessageLookupByLibrary;
import 'package:shared_services/shared_services.dart';

final class Catalog extends MessageLookupByLibrary {
  Catalog(this.messages);

  @override
  final Map<String, dynamic> messages;

  @override
  String get localeName => 'ar';
}

void main() {
  test('serves every catalog registered for the same locale', () {
    final lookup = MergedMessageLookup()
      ..addLocale(
        'ar',
        (_) => Catalog({'app': MessageLookupByLibrary.simpleMessage('فسحة')}),
      )
      ..addLocale(
        'ar',
        (_) =>
            Catalog({'close': MessageLookupByLibrary.simpleMessage('إغلاق')}),
      );

    expect(lookup.lookupMessage('Fusha', 'ar', 'app', null, null), 'فسحة');
    expect(lookup.lookupMessage('close', 'ar', 'close', null, null), 'إغلاق');
    expect(lookup.lookupMessage('Other', 'ar', 'other', null, null), 'Other');
    expect(lookup.lookupMessage('close', 'en', 'close', null, null), 'close');
  });
}

import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:shared_services/shared_services.dart';

void main() {
  test(
    'SharedPreferencesStore reads and writes through the SDK Storage',
    () async {
      SharedPreferences.setMockInitialValues({
        ThemePreferenceCubit.storageKey: 'dark',
      });
      final store = SharedPreferencesStore();

      expect(await store.read(ThemePreferenceCubit.storageKey), 'dark');
      expect(await store.read(LocalePreferenceCubit.storageKey), isNull);

      await store.write(LocalePreferenceCubit.storageKey, 'en');
      expect(await store.read(LocalePreferenceCubit.storageKey), 'en');
    },
  );
}

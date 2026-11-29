import 'package:design_system/design_system.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_services/shared_services.dart';

final class FailingStore implements PreferenceStore {
  @override
  Future<String?> read(String key) => Future.error(StateError('unavailable'));

  @override
  Future<void> write(String key, String value) =>
      Future.error(StateError('unavailable'));
}

void main() {
  group('ThemePreferenceCubit', () {
    test('defaults to system and restores a saved choice', () async {
      final store = InMemoryPreferenceStore({
        ThemePreferenceCubit.storageKey: 'dark',
      });
      final cubit = ThemePreferenceCubit(store);
      expect(cubit.state, AppThemeMode.system);

      await cubit.load();
      expect(cubit.state, AppThemeMode.dark);
      expect(cubit.state.themeMode.name, 'dark');
      await cubit.close();
    });

    test('persists an explicit selection', () async {
      final store = InMemoryPreferenceStore();
      final cubit = ThemePreferenceCubit(store);
      await cubit.select(AppThemeMode.light);

      expect(cubit.state, AppThemeMode.light);
      expect(await store.read(ThemePreferenceCubit.storageKey), 'light');
      await cubit.close();
    });

    test('ignores invalid stored values and storage failures', () async {
      final invalid = ThemePreferenceCubit(
        InMemoryPreferenceStore({ThemePreferenceCubit.storageKey: 'neon'}),
      );
      await invalid.load();
      expect(invalid.state, AppThemeMode.system);

      final failing = ThemePreferenceCubit(FailingStore());
      await failing.load();
      await failing.select(AppThemeMode.dark);
      expect(failing.state, AppThemeMode.dark);

      await invalid.close();
      await failing.close();
    });
  });

  group('LocalePreferenceCubit', () {
    const supported = [Locale('ar'), Locale('en')];

    LocalePreferenceCubit cubit(PreferenceStore store) => LocalePreferenceCubit(
      supportedLocales: supported,
      defaultLocale: const Locale('ar'),
      store: store,
    );

    test(
      'starts with the app default and restores a supported choice',
      () async {
        final subject = cubit(
          InMemoryPreferenceStore({LocalePreferenceCubit.storageKey: 'en'}),
        );
        expect(subject.state, const Locale('ar'));
        await subject.load();
        expect(subject.state, const Locale('en'));
        await subject.close();
      },
    );

    test('never activates a locale the app does not ship', () async {
      final subject = cubit(
        InMemoryPreferenceStore({LocalePreferenceCubit.storageKey: 'he'}),
      );
      await subject.load();
      expect(subject.state, const Locale('ar'));
      expect(() => subject.select(const Locale('he')), throwsArgumentError);
      await subject.close();
    });

    test('persists a supported selection', () async {
      final store = InMemoryPreferenceStore();
      final subject = cubit(store);
      await subject.select(const Locale('en'));
      expect(await store.read(LocalePreferenceCubit.storageKey), 'en');
      await subject.close();
    });
  });
}

import 'dart:math' as math;

import 'package:design_system/design_system.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

double _ratio(Color a, Color b) {
  final la = a.computeLuminance();
  final lb = b.computeLuminance();
  return (math.max(la, lb) + 0.05) / (math.min(la, lb) + 0.05);
}

void main() {
  group('AppSeason.of', () {
    test('maps Northern Hemisphere boundaries', () {
      final cases = {
        DateTime(2026, 3, 20): AppSeason.winter,
        DateTime(2026, 3, 21): AppSeason.spring,
        DateTime(2026, 6, 20): AppSeason.spring,
        DateTime(2026, 6, 21): AppSeason.summer,
        DateTime(2026, 9, 22): AppSeason.summer,
        DateTime(2026, 9, 23): AppSeason.autumn,
        DateTime(2026, 12, 20): AppSeason.autumn,
        DateTime(2026, 12, 21): AppSeason.winter,
        DateTime(2026, 1, 15): AppSeason.winter,
      };
      cases.forEach((date, season) {
        expect(AppSeason.of(date), season, reason: '$date');
      });
    });

    test('offsets the Southern Hemisphere by two seasons', () {
      expect(
        AppSeason.of(DateTime(2026, 7, 1), hemisphere: .south),
        AppSeason.winter,
      );
      expect(
        AppSeason.of(DateTime(2026, 12, 25), hemisphere: .south),
        AppSeason.summer,
      );
    });
  });

  group('all season and brightness combinations', () {
    for (final season in AppSeason.values) {
      for (final brightness in Brightness.values) {
        final name = '${season.name} ${brightness.name}';
        final theme = brightness == .light
            ? AppTheme.light(locale: const Locale('en'), season: season)
            : AppTheme.dark(locale: const Locale('en'), season: season);
        final s = theme.colorScheme;
        final ext = theme.extension<AppColorsExtension>()!;

        test('$name keeps WCAG AA text contrast', () {
          final pairs = {
            'primary': (s.onPrimary, s.primary),
            'secondary': (s.onSecondary, s.secondary),
            'tertiary': (s.onTertiary, s.tertiary),
            'secondaryContainer': (
              s.onSecondaryContainer,
              s.secondaryContainer,
            ),
            'tertiaryContainer': (s.onTertiaryContainer, s.tertiaryContainer),
            'primaryContainer': (s.onPrimaryContainer, s.primaryContainer),
            'surface': (s.onSurface, s.surface),
            'surfaceVariant': (s.onSurfaceVariant, s.surfaceContainer),
            'background': (ext.primaryText, ext.background),
            'secondaryText': (ext.secondaryText, ext.background),
            'secondary on surface': (s.secondary, s.surface),
            'tertiary on surface': (s.tertiary, s.surface),
            'success': (ext.success, ext.surface),
            'error': (ext.error, ext.surface),
            'warning': (ext.warning, ext.surface),
            'info': (ext.info, ext.surface),
            'success on background': (ext.success, ext.background),
            'error on background': (ext.error, ext.background),
            'warning on background': (ext.warning, ext.background),
            'info on background': (ext.info, ext.background),
            'success on elevated': (ext.success, ext.elevatedSurface),
            'error on elevated': (ext.error, ext.elevatedSurface),
            'warning on elevated': (ext.warning, ext.elevatedSurface),
            'info on elevated': (ext.info, ext.elevatedSurface),
            'secondary on background': (s.secondary, ext.background),
            'tertiary on background': (s.tertiary, ext.background),
            'onError': (s.onError, s.error),
          };
          pairs.forEach((label, c) {
            expect(
              _ratio(c.$1, c.$2),
              greaterThanOrEqualTo(4.5),
              reason: '$name $label',
            );
          });
        });

        test('$name accents stay distinguishable from semantic colors', () {
          double hue(Color c) => HSLColor.fromColor(c).hue;
          double gap(Color a, Color b) {
            final d = (hue(a) - hue(b)).abs();
            return math.min(d, 360 - d);
          }

          for (final accent in [s.secondary, s.tertiary]) {
            expect(gap(accent, ext.success), greaterThanOrEqualTo(25));
            expect(gap(accent, ext.info), greaterThanOrEqualTo(15));
          }
        });

        test('$name keeps semantic colors and brand primary', () {
          final base = brightness == .light
              ? AppTheme.light(locale: const Locale('en'), season: .summer)
              : AppTheme.dark(locale: const Locale('en'), season: .summer);
          final b = base.extension<AppColorsExtension>()!;
          expect(ext.success, b.success);
          expect(ext.error, b.error);
          expect(ext.warning, b.warning);
          expect(ext.info, b.info);
          expect(s.primary, base.colorScheme.primary);
          expect(ext.season, season);
        });
      }
    }

    test('seasons differ visually', () {
      final secondaries = {
        for (final s in AppSeason.values)
          AppTheme.light(
            locale: const Locale('en'),
            season: s,
          ).colorScheme.secondary,
      };
      expect(secondaries.length, AppSeason.values.length);
    });
  });

  for (final dir in TextDirection.values) {
    for (final scale in [1.0, 2.0]) {
      for (final size in [const Size(360, 640), const Size(820, 1180)]) {
        testWidgets('badge and chip lay out in $dir at ${size.width}x$scale', (
          tester,
        ) async {
          tester.view.physicalSize = size;
          tester.view.devicePixelRatio = 1;
          addTearDown(tester.view.reset);
          await tester.pumpWidget(
            MaterialApp(
              theme: AppTheme.light(locale: const Locale('en')),
              home: Directionality(
                textDirection: dir,
                child: MediaQuery(
                  data: MediaQueryData(
                    size: size,
                    textScaler: TextScaler.linear(scale),
                  ),
                  child: const Scaffold(
                    body: Center(
                      child: AppNotificationBadge(
                        count: 120,
                        child: SizedBox(width: 48, height: 48),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          );
          expect(tester.takeException(), isNull);
          final box = tester.getRect(find.byType(SizedBox).first);
          final badge = tester.getRect(find.text('99+'));
          if (dir == TextDirection.rtl) {
            expect(badge.left, closeTo(box.left + 10.5, 1));
          } else {
            expect(badge.right, closeTo(box.right - 10.5, 1));
          }
        });
      }
    }
  }
}

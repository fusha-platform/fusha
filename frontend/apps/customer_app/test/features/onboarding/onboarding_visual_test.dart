import 'dart:async';
import 'dart:io';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:customer_mobile/app/app.dart';
import 'package:customer_mobile/core/di/injection.dart';
import 'package:customer_mobile/features/home/domain/home_feed.dart';
import 'package:customer_mobile/features/onboarding/domain/onboarding_repository.dart';
import 'package:customer_mobile/features/onboarding/presentation/pages/onboarding_page.dart';
import 'package:customer_mobile/features/onboarding/presentation/pages/splash_page.dart';
import 'package:customer_mobile/features/onboarding/presentation/widgets/fusha_backdrop.dart';
import 'package:customer_mobile/generated/l10n.dart';
import 'package:design_system/design_system.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_services/shared_services.dart';

class _EmptyFeed implements HomeFeedRepository {
  @override
  Future<HomeFeed> load() async => const HomeFeed();
}

class _NeverCompleted implements OnboardingRepository {
  @override
  Future<bool> isCompleted() => Completer<bool>().future;

  @override
  Future<void> markCompleted() async {}
}

class _Pixels {
  _Pixels(this.width, this.height, this.data);

  final int width;
  final int height;
  final ByteData data;

  Color at(int x, int y) {
    final o = (y * width + x) * 4;
    return Color.fromARGB(
      255,
      data.getUint8(o),
      data.getUint8(o + 1),
      data.getUint8(o + 2),
    );
  }

  Color lightest(Rect outer, Rect inner) {
    var worst = const Color(0xFF000000);
    var worstLuminance = -1.0;
    final o = outer.intersect(Rect.fromLTWH(0, 0, width * 1.0, height * 1.0));
    for (var y = o.top.floor(); y < o.bottom.ceil(); y++) {
      for (var x = o.left.floor(); x < o.right.ceil(); x++) {
        if (inner.contains(Offset(x + 0.5, y + 0.5))) continue;
        final c = at(x, y);
        final l = c.computeLuminance();
        if (l > worstLuminance) {
          worstLuminance = l;
          worst = c;
        }
      }
    }
    return worst;
  }
}

const _phone = Size(412, 915);
const _boundaryKey = ValueKey('capture');

double _contrast(Color a, Color b) {
  final la = a.computeLuminance();
  final lb = b.computeLuminance();
  return (math.max(la, lb) + 0.05) / (math.min(la, lb) + 0.05);
}

List<double> _lab(Color c) {
  double f(double v) =>
      v <= 0.04045 ? v / 12.92 : math.pow((v + 0.055) / 1.055, 2.4).toDouble();
  final r = f(c.r);
  final g = f(c.g);
  final b = f(c.b);
  final x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  final y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  final z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  double t(double v) =>
      v > 0.008856 ? math.pow(v, 1 / 3).toDouble() : 7.787 * v + 16 / 116;
  return [116 * t(y) - 16, 500 * (t(x) - t(y)), 200 * (t(y) - t(z))];
}

double _deltaE(Color a, Color b) {
  final p = _lab(a);
  final q = _lab(b);
  return math.sqrt(
    math.pow(p[0] - q[0], 2) +
        math.pow(p[1] - q[1], 2) +
        math.pow(p[2] - q[2], 2),
  );
}

ThemeData _theme(bool dark, AppSeason season, Locale locale) => dark
    ? AppTheme.dark(locale: locale, season: season)
    : AppTheme.light(locale: locale, season: season);

Future<void> _pumpPage(
  WidgetTester tester,
  Widget page, {
  required bool dark,
  required AppSeason season,
  required String lang,
  required bool reduceMotion,
  Size size = _phone,
  double scale = 1.0,
}) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1;
  tester.platformDispatcher.textScaleFactorTestValue = scale;
  tester.platformDispatcher.accessibilityFeaturesTestValue =
      FakeAccessibilityFeatures(disableAnimations: reduceMotion);
  addTearDown(() {
    tester.view.reset();
    tester.platformDispatcher.clearTextScaleFactorTestValue();
    tester.platformDispatcher.clearAccessibilityFeaturesTestValue();
  });
  final locale = Locale(lang);
  await tester.pumpWidget(
    RepaintBoundary(
      key: _boundaryKey,
      child: MaterialApp(
        debugShowCheckedModeBanner: false,
        locale: locale,
        supportedLocales: AppLocalizations.delegate.supportedLocales,
        localizationsDelegates: [
          AppLocalizations.delegate,
          ...GlobalMaterialLocalizations.delegates,
        ],
        theme: _theme(dark, season, locale),
        home: page,
      ),
    ),
  );
  await _settle(tester, reduceMotion);
}

Future<void> _settle(WidgetTester tester, bool reduceMotion) async {
  if (reduceMotion) {
    await tester.pumpAndSettle();
  } else {
    await tester.pump(const Duration(milliseconds: 2500));
  }
}

Future<void> _loadFonts() async {
  Future<void> load(String family, List<String> files) async {
    final loader = FontLoader(family);
    for (final f in files) {
      loader.addFont(
        Future.value(
          ByteData.sublistView(
            File('../../packages/design_system/$f').readAsBytesSync(),
          ),
        ),
      );
    }
    await loader.load();
  }

  await load('packages/design_system/IBMPlexSansArabic', [
    for (final w in ['Regular', 'Medium', 'SemiBold', 'Bold'])
      'assets/fonts/ibm_plex_sans_arabic/IBMPlexSansArabic-$w.ttf',
  ]);
  await load('packages/design_system/Inter', [
    for (final w in ['Regular', 'Medium', 'SemiBold', 'Bold'])
      'assets/fonts/inter/Inter_18pt-$w.ttf',
  ]);
  final icons = File(
    '${Platform.environment['FLUTTER_ROOT']}'
    '/bin/cache/artifacts/material_fonts/materialicons-regular.otf',
  );
  await (FontLoader('MaterialIcons')
        ..addFont(Future.value(ByteData.sublistView(icons.readAsBytesSync()))))
      .load();
}

Future<_Pixels> _capture(WidgetTester tester, [String name = 'shot']) async {
  final boundary =
      tester.renderObject(find.byKey(_boundaryKey)) as RenderRepaintBoundary;
  final pixels = await tester.runAsync(() async {
    final image = await boundary.toImage();
    final data = await image.toByteData();
    const dumpDir = String.fromEnvironment('DUMP_DIR');
    if (dumpDir.isNotEmpty) {
      final png = await image.toByteData(format: ui.ImageByteFormat.png);
      File('$dumpDir/$name.png').writeAsBytesSync(png!.buffer.asUint8List());
    }
    return _Pixels(image.width, image.height, data!);
  });
  return pixels!;
}

void _expectLegible(
  _Pixels pixels,
  Finder text,
  WidgetTester tester,
  String what, {
  double ratio = 4.5,
}) {
  final rect = tester.getRect(text);
  final bands = [
    Rect.fromLTRB(rect.left - 20, rect.top, rect.left - 3, rect.bottom),
    Rect.fromLTRB(rect.right + 3, rect.top, rect.right + 20, rect.bottom),
  ];
  final bg = bands
      .map((b) => pixels.lightest(b, Rect.zero))
      .reduce((a, b) => a.computeLuminance() >= b.computeLuminance() ? a : b);
  expect(
    _contrast(Colors.white, bg),
    greaterThanOrEqualTo(ratio),
    reason: '$what over ${bg.toARGB32().toRadixString(16)}',
  );
}

Future<AppLocalizations> _l10n(String lang) =>
    AppLocalizations.delegate.load(Locale(lang));

void main() {
  installMergedMessageLookup();
  setUpAll(_loadFonts);
  for (final dark in [false, true]) {
    for (final season in AppSeason.values) {
      testWidgets('scene gradients keep white AA on $season dark=$dark', (
        tester,
      ) async {
        late BuildContext ctx;
        await tester.pumpWidget(
          MaterialApp(
            theme: _theme(dark, season, const Locale('en')),
            home: Builder(
              builder: (c) {
                ctx = c;
                return const SizedBox();
              },
            ),
          ),
        );
        await tester.pumpAndSettle();
        final tops = <Color>[];
        for (var i = 0; i < 3; i++) {
          final g = sceneGradient(ctx, i);
          tops.add(g.first);
          expect(
            whiteContrast(onSceneWorstCase(g.first)),
            greaterThanOrEqualTo(4.5),
          );
          expect(whiteContrast(g.last), greaterThanOrEqualTo(4.5));
        }
        expect(tops.toSet().length, 3);
      });
    }

    testWidgets('onboarding scenes differ across seasons dark=$dark', (
      tester,
    ) async {
      final byScene = <int, Map<AppSeason, Color>>{
        for (var i = 0; i < 3; i++) i: {},
      };
      for (final season in AppSeason.values) {
        late BuildContext ctx;
        await tester.pumpWidget(
          MaterialApp(
            theme: _theme(dark, season, const Locale('en')),
            home: Builder(
              builder: (c) {
                ctx = c;
                return const SizedBox();
              },
            ),
          ),
        );
        await tester.pumpAndSettle();
        for (var i = 0; i < 3; i++) {
          byScene[i]![season] = sceneGradient(ctx, i).first;
        }
      }
      const minimum = 8.0;
      for (var i = 0; i < 3; i++) {
        for (final a in AppSeason.values) {
          for (final b in AppSeason.values) {
            if (a.index >= b.index) continue;
            expect(
              _deltaE(byScene[i]![a]!, byScene[i]![b]!),
              greaterThanOrEqualTo(minimum),
              reason: 'scene $i $a vs $b',
            );
          }
        }
      }
      for (final season in AppSeason.values) {
        for (var i = 0; i < 2; i++) {
          expect(
            _deltaE(byScene[i]![season]!, byScene[i + 1]![season]!),
            greaterThanOrEqualTo(minimum),
            reason: '$season scenes $i and ${i + 1}',
          );
        }
      }
    });
  }

  for (final lang in ['ar', 'en']) {
    for (final dark in [false, true]) {
      for (final season in AppSeason.values) {
        for (final reduce in [true, false]) {
          testWidgets(
            'splash renders legibly and centred $lang $season dark=$dark '
            'reduce=$reduce',
            (tester) async {
              await getIt.reset();
              getIt.registerSingleton<OnboardingRepository>(_NeverCompleted());
              addTearDown(getIt.reset);
              final l10n = await _l10n(lang);
              await _pumpPage(
                tester,
                const SplashPage(),
                dark: dark,
                season: season,
                lang: lang,
                reduceMotion: reduce,
              );
              final pixels = await _capture(
                tester,
                'splash_${lang}_${season.name}_${dark ? 'dark' : 'light'}'
                '_${reduce ? 'static' : 'anim'}',
              );
              final title = find.text(l10n.appTitle);
              final tagline = find.text(l10n.splashTagline);
              expect(title, findsOneWidget);
              expect(tagline, findsOneWidget);
              _expectLegible(pixels, title, tester, 'title');
              _expectLegible(pixels, tagline, tester, 'tagline');
              expect(tester.getCenter(title).dx, closeTo(_phone.width / 2, 1));
              expect(
                tester.getCenter(tagline).dx,
                closeTo(_phone.width / 2, 1),
              );
              expect(tester.takeException(), isNull);
            },
          );
        }
      }
    }
  }

  for (final lang in ['ar', 'en']) {
    final rtl = lang == 'ar';
    for (final dark in [false, true]) {
      for (final season in AppSeason.values) {
        testWidgets(
          'onboarding scenes are legible and mirrored $lang $season dark=$dark',
          (tester) async {
            await getIt.reset();
            getIt.registerSingleton<OnboardingRepository>(_NeverCompleted());
            addTearDown(getIt.reset);
            final l10n = await _l10n(lang);
            await _pumpPage(
              tester,
              const OnboardingPage(),
              dark: dark,
              season: season,
              lang: lang,
              reduceMotion: true,
            );
            final titles = [
              l10n.onboardingDiscoverTitle,
              l10n.onboardingBookTitle,
              l10n.onboardingShareTitle,
            ];
            final bodies = [
              l10n.onboardingDiscoverBody,
              l10n.onboardingBookBody,
              l10n.onboardingShareBody,
            ];
            final dotFinder = find.byWidgetPredicate(
              (w) =>
                  w is Container &&
                  w.constraints?.maxHeight == 8 &&
                  w.decoration is BoxDecoration,
            );
            for (var page = 0; page < 3; page++) {
              final pixels = await _capture(
                tester,
                'onb${page}_${lang}_${season.name}_${dark ? 'dark' : 'light'}',
              );
              _expectLegible(pixels, find.text(titles[page]), tester, 'title');
              _expectLegible(pixels, find.text(bodies[page]), tester, 'body');

              final last = page == 2;
              final skip = find.text(l10n.onboardingSkip);
              if (!last) {
                _expectLegible(pixels, skip, tester, 'skip');
                final skipCenter = tester.getCenter(skip).dx;
                expect(
                  rtl
                      ? skipCenter < _phone.width / 2
                      : skipCenter > _phone.width / 2,
                  isTrue,
                  reason: 'skip sits at the end edge',
                );
              }

              final dots = tester.widgetList(dotFinder).length;
              expect(dots, 3);
              for (var d = 0; d < 3; d++) {
                final rect = tester.getRect(
                  find
                      .descendant(
                        of: dotFinder.at(d),
                        matching: find.byType(DecoratedBox),
                      )
                      .first,
                );
                final bg = pixels.lightest(rect.inflate(4), rect.inflate(1));
                final fill = pixels.at(
                  rect.center.dx.floor(),
                  rect.center.dy.floor(),
                );
                expect(
                  _contrast(fill, bg),
                  greaterThanOrEqualTo(3),
                  reason: 'dot $d on page $page',
                );
              }
              final firstDot = tester.getCenter(dotFinder.first).dx;
              final cta = tester.getCenter(find.byType(FilledButton)).dx;
              expect(
                rtl ? firstDot > cta : firstDot < cta,
                isTrue,
                reason: 'dots start-aligned, cta at the end',
              );
              expect(
                tester.getCenter(dotFinder.first).dx,
                rtl
                    ? greaterThan(_phone.width / 2)
                    : lessThan(_phone.width / 2),
              );

              final icon = tester.widget<Icon>(
                find.descendant(
                  of: find.byType(FilledButton),
                  matching: find.byType(Icon),
                ),
              );
              expect(icon.icon!.matchTextDirection, !last);
              final mirrored = tester
                  .widgetList<Transform>(
                    find.descendant(
                      of: find.byType(Icon),
                      matching: find.byType(Transform),
                    ),
                  )
                  .any((t) => t.transform.storage[0] < 0);
              expect(
                mirrored,
                last ? isFalse : rtl,
                reason: 'forward arrow mirrors in RTL',
              );

              if (!last) {
                await tester.tap(find.byType(FilledButton));
                await tester.pumpAndSettle();
              }
            }
            expect(tester.takeException(), isNull);
          },
        );
      }
    }
  }

  for (final lang in ['ar', 'en']) {
    for (final size in const [
      Size(360, 640),
      Size(412, 915),
      Size(820, 1180),
    ]) {
      for (final scale in const [1.0, 1.3, 1.6]) {
        for (final reduce in [true, false]) {
          testWidgets(
            'splash and onboarding lay out $lang $size x$scale reduce=$reduce',
            (tester) async {
              await getIt.reset();
              tester.view.physicalSize = size;
              tester.view.devicePixelRatio = 1;
              tester.platformDispatcher.textScaleFactorTestValue = scale;
              tester.platformDispatcher.accessibilityFeaturesTestValue =
                  FakeAccessibilityFeatures(disableAnimations: reduce);
              addTearDown(() {
                tester.view.reset();
                tester.platformDispatcher.clearTextScaleFactorTestValue();
                tester.platformDispatcher.clearAccessibilityFeaturesTestValue();
              });
              getIt.registerSingleton<HomeFeedRepository>(_EmptyFeed());
              configureDependencies(
                preferenceStore: InMemoryPreferenceStore({
                  LocalePreferenceCubit.storageKey: lang,
                }),
              );
              await restorePreferences();
              await tester.pumpWidget(const FushaCustomerApp());
              await tester.pump(const Duration(milliseconds: 600));
              if (!reduce) expect(find.byType(SplashPage), findsOneWidget);
              expect(tester.takeException(), isNull);
              await tester.pump(const Duration(seconds: 3));
              await tester.pump(const Duration(seconds: 1));
              expect(find.byType(FilledButton), findsOneWidget);
              expect(tester.takeException(), isNull);
              for (var i = 0; i < 2; i++) {
                await tester.tap(find.byType(FilledButton));
                await tester.pump(const Duration(seconds: 1));
                await tester.pump(const Duration(seconds: 1));
                expect(tester.takeException(), isNull);
              }
              await getIt.reset();
            },
          );
        }
      }
    }
  }
}

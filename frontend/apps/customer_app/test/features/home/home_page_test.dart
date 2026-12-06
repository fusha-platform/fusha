import 'dart:io';

import 'package:customer_mobile/features/home/domain/home_feed.dart';
import 'package:customer_mobile/features/home/presentation/cubit/home_cubit.dart';
import 'package:customer_mobile/features/home/presentation/pages/home_page.dart';
import 'package:customer_mobile/generated/l10n.dart';
import 'package:design_system/design_system.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:localization/generated/l10n.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nerd/nerd.dart';
import 'package:shared_services/shared_services.dart';

class _FakeRepository implements HomeFeedRepository {
  _FakeRepository(this.feed, {this.fail = false});

  HomeFeed feed;
  bool fail;

  @override
  Future<HomeFeed> load() async {
    if (fail) throw StateError('offline');
    return feed;
  }
}

ExperienceSummary _item(String id, String category) => ExperienceSummary(
  id: id,
  title: 'Experience $id with a rather long title that wraps',
  providerName: 'Provider $id',
  areaName: 'Area $id',
  categoryId: category,
  priceLabel: '45',
);

final _feed = HomeFeed(
  categories: const [
    ExperienceCategory(id: 'a', name: 'Outdoors'),
    ExperienceCategory(id: 'b', name: 'Food'),
  ],
  featured: [_item('1', 'a'), _item('2', 'b')],
  sections: [
    HomeSection(
      id: 's',
      title: 'This weekend',
      experiences: [_item('3', 'a'), _item('4', 'b')],
    ),
  ],
);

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
}

Widget _app(
  HomeFeedRepository repo, {
  Locale locale = const Locale('en'),
  bool dark = false,
  AppSeason season = .summer,
  double textScale = 1,
}) {
  final theme = dark
      ? AppTheme.dark(locale: locale, season: season)
      : AppTheme.light(locale: locale, season: season);
  return MaterialApp(
    debugShowCheckedModeBanner: false,
    locale: locale,
    theme: theme,
    supportedLocales: AppLocalizations.delegate.supportedLocales,
    localizationsDelegates: [
      AppLocalizations.delegate,
      Translate.delegate,
      ...GlobalMaterialLocalizations.delegates,
    ],
    builder: (context, child) => MediaQuery(
      data: MediaQuery.of(context).copyWith(textScaler: .linear(textScale)),
      child: child!,
    ),
    home: BlocProvider(
      create: (_) => HomeCubit(repo)..load(),
      child: const HomeView(),
    ),
  );
}

Future<void> _phone(WidgetTester tester) async {
  tester.view.physicalSize = const Size(360 * 3, 780 * 3);
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.reset);
}

void main() {
  setUpAll(() async {
    installMergedMessageLookup();
    await _loadFonts();
  });

  testWidgets('shows featured and curated sections, filters by category', (
    tester,
  ) async {
    await _phone(tester);
    await tester.pumpWidget(_app(_FakeRepository(_feed)));
    await tester.pumpAndSettle();

    expect(find.text('Featured experiences'), findsOneWidget);
    expect(find.text('This weekend'), findsOneWidget);

    await tester.tap(find.text('Food'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Experience 1 '), findsNothing);
    expect(find.textContaining('Experience 2 '), findsOneWidget);
  });

  testWidgets('shows the empty state for an empty feed', (tester) async {
    await _phone(tester);
    await tester.pumpWidget(_app(_FakeRepository(const HomeFeed())));
    await tester.pumpAndSettle();
    expect(find.text('Experiences are on the way'), findsOneWidget);
  });

  testWidgets('shows the error state and retries', (tester) async {
    await _phone(tester);
    final repo = _FakeRepository(_feed, fail: true);
    await tester.pumpWidget(_app(repo));
    await tester.pumpAndSettle();
    expect(find.text('Could not load experiences'), findsOneWidget);

    repo.fail = false;
    await tester.tap(find.text('Try again'));
    await tester.pumpAndSettle();
    expect(find.text('Featured experiences'), findsOneWidget);
  });

  group('layout matrix', () {
    for (final locale in const [Locale('en'), Locale('ar', 'PS')]) {
      for (final dark in [false, true]) {
        for (final season in AppSeason.values) {
          for (final scale in [1.0, 1.6]) {
            testWidgets(
              '${locale.toLanguageTag()} dark=$dark ${season.name} x$scale',
              (tester) async {
                await _phone(tester);
                await tester.pumpWidget(
                  _app(
                    _FakeRepository(_feed),
                    locale: locale,
                    dark: dark,
                    season: season,
                    textScale: scale,
                  ),
                );
                await tester.pumpAndSettle();
                expect(tester.takeException(), isNull);
                final shot = Platform.environment['HOME_SHOTS'];
                if (shot != null && (scale == 1.6 || season == .summer)) {
                  await expectLater(
                    find.byType(MaterialApp),
                    matchesGoldenFile(
                      '$shot/${locale.languageCode}_${dark ? 'dark' : 'light'}_${season.name}_$scale.png',
                    ),
                  );
                }
              },
            );
          }
        }
      }
    }
  });
}

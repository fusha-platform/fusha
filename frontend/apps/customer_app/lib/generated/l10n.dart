// GENERATED CODE - DO NOT MODIFY BY HAND
import 'package:material_ui/material_ui.dart';
import 'package:localization/exports.dart';

import 'intl/messages_all.dart';

// **************************************************************************
// Generator: Flutter Intl IDE plugin
// Made by Localizely
// **************************************************************************

// ignore_for_file: non_constant_identifier_names, lines_longer_than_80_chars
// ignore_for_file: join_return_with_assignment, prefer_final_in_for_each
// ignore_for_file: avoid_redundant_argument_values, avoid_escaping_inner_quotes

class AppLocalizations {
  AppLocalizations();

  static AppLocalizations? _current;

  static AppLocalizations get current {
    assert(
      _current != null,
      'No instance of AppLocalizations was loaded. Try to initialize the AppLocalizations delegate before accessing AppLocalizations.current.',
    );
    return _current!;
  }

  static const AppLocalizationDelegate delegate = AppLocalizationDelegate();

  static Future<AppLocalizations> load(Locale locale) {
    final name = (locale.countryCode?.isEmpty ?? false)
        ? locale.languageCode
        : locale.toString();
    final localeName = Intl.canonicalizedLocale(name);
    return initializeMessages(localeName).then((_) {
      Intl.defaultLocale = localeName;
      final instance = AppLocalizations();
      AppLocalizations._current = instance;

      return instance;
    });
  }

  static AppLocalizations of(BuildContext context) {
    final instance = AppLocalizations.maybeOf(context);
    assert(
      instance != null,
      'No instance of AppLocalizations present in the widget tree. Did you add AppLocalizations.delegate in localizationsDelegates?',
    );
    return instance!;
  }

  static AppLocalizations? maybeOf(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  /// `Fusha`
  String get appTitle {
    return Intl.message('Fusha', name: 'appTitle', desc: '', args: []);
  }

  /// `Discover new experiences`
  String get homeWelcome {
    return Intl.message(
      'Discover new experiences',
      name: 'homeWelcome',
      desc: '',
      args: [],
    );
  }

  /// `Find activities, places, and experiences worth sharing.`
  String get homeDescription {
    return Intl.message(
      'Find activities, places, and experiences worth sharing.',
      name: 'homeDescription',
      desc: '',
      args: [],
    );
  }

  /// `All of Palestine`
  String get homeLocation {
    return Intl.message(
      'All of Palestine',
      name: 'homeLocation',
      desc: '',
      args: [],
    );
  }

  /// `Search experiences, places and hosts`
  String get homeSearchHint {
    return Intl.message(
      'Search experiences, places and hosts',
      name: 'homeSearchHint',
      desc: '',
      args: [],
    );
  }

  /// `All`
  String get homeCategoryAll {
    return Intl.message('All', name: 'homeCategoryAll', desc: '', args: []);
  }

  /// `Featured experiences`
  String get homeFeaturedTitle {
    return Intl.message(
      'Featured experiences',
      name: 'homeFeaturedTitle',
      desc: '',
      args: [],
    );
  }

  /// `Experiences are on the way`
  String get homeEmptyTitle {
    return Intl.message(
      'Experiences are on the way',
      name: 'homeEmptyTitle',
      desc: '',
      args: [],
    );
  }

  /// `New activities and places will appear here as soon as they are published.`
  String get homeEmptyBody {
    return Intl.message(
      'New activities and places will appear here as soon as they are published.',
      name: 'homeEmptyBody',
      desc: '',
      args: [],
    );
  }

  /// `Nothing in this category yet`
  String get homeNoResultsTitle {
    return Intl.message(
      'Nothing in this category yet',
      name: 'homeNoResultsTitle',
      desc: '',
      args: [],
    );
  }

  /// `Try another category or look at everything.`
  String get homeNoResultsBody {
    return Intl.message(
      'Try another category or look at everything.',
      name: 'homeNoResultsBody',
      desc: '',
      args: [],
    );
  }

  /// `Could not load experiences`
  String get homeErrorTitle {
    return Intl.message(
      'Could not load experiences',
      name: 'homeErrorTitle',
      desc: '',
      args: [],
    );
  }

  /// `Check your connection and try again.`
  String get homeErrorBody {
    return Intl.message(
      'Check your connection and try again.',
      name: 'homeErrorBody',
      desc: '',
      args: [],
    );
  }

  /// `Try again`
  String get homeRetry {
    return Intl.message('Try again', name: 'homeRetry', desc: '', args: []);
  }

  /// `Could not refresh. Showing what was loaded earlier.`
  String get homeRefreshFailed {
    return Intl.message(
      'Could not refresh. Showing what was loaded earlier.',
      name: 'homeRefreshFailed',
      desc: '',
      args: [],
    );
  }

  /// `Room for what you love`
  String get splashTagline {
    return Intl.message(
      'Room for what you love',
      name: 'splashTagline',
      desc: '',
      args: [],
    );
  }

  /// `Skip`
  String get onboardingSkip {
    return Intl.message('Skip', name: 'onboardingSkip', desc: '', args: []);
  }

  /// `Next`
  String get onboardingNext {
    return Intl.message('Next', name: 'onboardingNext', desc: '', args: []);
  }

  /// `Get started`
  String get onboardingStart {
    return Intl.message(
      'Get started',
      name: 'onboardingStart',
      desc: '',
      args: [],
    );
  }

  /// `Page {current} of {total}`
  String onboardingPageLabel(int current, int total) {
    return Intl.message(
      'Page $current of $total',
      name: 'onboardingPageLabel',
      desc: '',
      args: [current, total],
    );
  }

  /// `Discover what's near you`
  String get onboardingDiscoverTitle {
    return Intl.message(
      'Discover what\'s near you',
      name: 'onboardingDiscoverTitle',
      desc: '',
      args: [],
    );
  }

  /// `Browse activities, places and experiences hosted by people near you.`
  String get onboardingDiscoverBody {
    return Intl.message(
      'Browse activities, places and experiences hosted by people near you.',
      name: 'onboardingDiscoverBody',
      desc: '',
      args: [],
    );
  }

  /// `Book with confidence`
  String get onboardingBookTitle {
    return Intl.message(
      'Book with confidence',
      name: 'onboardingBookTitle',
      desc: '',
      args: [],
    );
  }

  /// `See real availability and reserve your spot in a few taps.`
  String get onboardingBookBody {
    return Intl.message(
      'See real availability and reserve your spot in a few taps.',
      name: 'onboardingBookBody',
      desc: '',
      args: [],
    );
  }

  /// `Share the moment`
  String get onboardingShareTitle {
    return Intl.message(
      'Share the moment',
      name: 'onboardingShareTitle',
      desc: '',
      args: [],
    );
  }

  /// `Go together, meet new people and keep the memories alive.`
  String get onboardingShareBody {
    return Intl.message(
      'Go together, meet new people and keep the memories alive.',
      name: 'onboardingShareBody',
      desc: '',
      args: [],
    );
  }
}

class AppLocalizationDelegate extends LocalizationsDelegate<AppLocalizations> {
  const AppLocalizationDelegate();

  List<Locale> get supportedLocales {
    return const <Locale>[
      Locale.fromSubtags(languageCode: 'en'),
      Locale.fromSubtags(languageCode: 'ar', countryCode: 'PS'),
    ];
  }

  @override
  bool isSupported(Locale locale) => _isSupported(locale);
  @override
  Future<AppLocalizations> load(Locale locale) => AppLocalizations.load(locale);
  @override
  bool shouldReload(AppLocalizationDelegate old) => false;

  bool _isSupported(Locale locale) {
    for (var supportedLocale in supportedLocales) {
      if (supportedLocale.languageCode == locale.languageCode) {
        return true;
      }
    }
    return false;
  }
}

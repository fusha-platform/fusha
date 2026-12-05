enum AppHemisphere { north, south }

enum AppSeason {
  spring,
  summer,
  autumn,
  winter;

  /// Season for [date] using the astronomical dates of the Northern
  /// Hemisphere (Palestine): spring 21 Mar, summer 21 Jun, autumn 23 Sep,
  /// winter 21 Dec. The Southern Hemisphere is offset by two seasons.
  /// shortcut: fixed dates, not per-year equinox/solstice times; fine for a theme.
  static AppSeason of(DateTime date, {AppHemisphere hemisphere = .north}) {
    final day = date.month * 100 + date.day;
    final northern = switch (day) {
      >= 1221 || < 321 => winter,
      < 621 => spring,
      < 923 => summer,
      _ => autumn,
    };
    return hemisphere == .north ? northern : values[(northern.index + 2) % 4];
  }

  /// Start of the first day after [from] on which the season changes.
  static DateTime nextBoundary(DateTime from) {
    for (final year in [from.year, from.year + 1]) {
      for (final (month, day) in [(3, 21), (6, 21), (9, 23), (12, 21)]) {
        final boundary = DateTime(year, month, day);
        if (boundary.isAfter(from)) return boundary;
      }
    }
    throw StateError('unreachable');
  }

  static AppSeason current({AppHemisphere hemisphere = .north}) =>
      of(DateTime.now(), hemisphere: hemisphere);
}

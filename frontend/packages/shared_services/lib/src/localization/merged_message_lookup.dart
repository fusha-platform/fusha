import 'package:localization/exports.dart';

/// Lets the app's generated localizations and the SDK's (`Translate`) serve the same locale.
///
/// intl's default lookup keeps only the first generated library registered for a locale,
/// so whichever of them loaded second fell back to its English source text.
/// A regional locale such as `ar_PS` also reads the catalogs of its language (`ar`), because the
/// SDK ships language-only catalogs.
final class MergedMessageLookup implements MessageLookup {
  final Map<String, List<MessageLookupByLibrary>> _catalogs = {};

  @override
  void addLocale(
    String localeName,
    MessageLookupByLibrary? Function(String) findLocale,
  ) {
    final canonical = Intl.canonicalizedLocale(localeName);
    final catalog = findLocale(canonical);
    if (catalog == null) return;
    for (final name in {localeName, canonical}) {
      final catalogs = _catalogs.putIfAbsent(name, () => []);
      if (!catalogs.contains(catalog)) catalogs.add(catalog);
    }
  }

  @override
  String? lookupMessage(
    String? messageText,
    String? locale,
    String? name,
    List<Object>? args,
    String? meaning, {
    MessageIfAbsent? ifAbsent,
  }) {
    final verified = Intl.verifiedLocale(
      locale ?? Intl.getCurrentLocale(),
      _catalogs.containsKey,
      onFailure: (_) => null,
    );
    final names = {?verified, if (verified != null) Intl.shortLocale(verified)};
    for (final catalog in [for (final n in names) ...?_catalogs[n]]) {
      final message = catalog.lookupMessage(
        messageText,
        locale,
        name,
        args,
        meaning,
        ifAbsent: (_, _) => null,
      );
      if (message != null) return message;
    }
    return ifAbsent == null ? messageText : ifAbsent(messageText, args);
  }
}

/// Installs [MergedMessageLookup]. Call it before any localizations load.
void installMergedMessageLookup() {
  initializeInternalMessageLookup(MergedMessageLookup.new);
  assert(
    messageLookup is MergedMessageLookup,
    'Localizations loaded before the merged message lookup was installed.',
  );
}

// Checks user-facing text rules for the Flutter workspace.
//
//   dart run tools/check_ui_text.dart   (from the frontend/ workspace root)
//
// 1. Localization completeness: every ARB file of an app defines exactly the message keys of
//    its template (app_en.arb). A region file such as app_ar_SA.arb must define every key
//    itself, so no dialect silently falls back to another.
// 2. `@@locale` matches the file name.
// 3. No emoji in application UI sources (lib/**/*.dart) or ARB files.
//
// Exits with code 1 and prints each violation when a rule fails.
import 'dart:convert';
import 'dart:io';

const _appsDir = 'apps';
const _packagesDir = 'packages';

// Emoji and pictograph ranges, plus emoji presentation and keycap modifiers.
final _emoji = RegExp(
  '[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{20E3}]',
  unicode: true,
);

void main() {
  final violations = <String>[..._checkLocalizations(), ..._checkEmoji()];

  if (violations.isEmpty) {
    stdout.writeln('UI text checks passed.');
    return;
  }
  for (final violation in violations) {
    stderr.writeln(violation);
  }
  stderr.writeln('${violations.length} UI text violation(s).');
  exitCode = 1;
}

Iterable<String> _checkLocalizations() sync* {
  final apps = Directory(_appsDir).listSync().whereType<Directory>();
  for (final app in apps) {
    final l10nDir = Directory('${app.path}/lib/l10n');
    if (!l10nDir.existsSync()) continue;

    final arbFiles = l10nDir
        .listSync()
        .whereType<File>()
        .where((f) => f.path.endsWith('.arb'))
        .toList();
    final template = arbFiles.where((f) => f.path.endsWith('app_en.arb'));
    if (template.isEmpty) {
      yield '${l10nDir.path}: missing template app_en.arb';
      continue;
    }

    final templateKeys = _messageKeys(_readArb(template.single));
    for (final file in arbFiles) {
      final content = _readArb(file);
      final name = file.uri.pathSegments.last;
      final expectedLocale = name.substring(
        4,
        name.length - 4,
      ); // app_<locale>.arb
      if (content['@@locale'] != expectedLocale) {
        yield '${file.path}: @@locale must be "$expectedLocale"';
      }

      final keys = _messageKeys(content);
      for (final missing in templateKeys.difference(keys)) {
        yield '${file.path}: missing key "$missing"';
      }
      for (final extra in keys.difference(templateKeys)) {
        yield '${file.path}: key "$extra" is not in app_en.arb';
      }
      for (final entry in content.entries) {
        if (!entry.key.startsWith('@') &&
            entry.value is String &&
            (entry.value as String).trim().isEmpty) {
          yield '${file.path}: key "${entry.key}" is empty';
        }
      }
    }
  }
}

Iterable<String> _checkEmoji() sync* {
  final roots = [
    ...Directory(_appsDir).listSync().whereType<Directory>(),
    ...Directory(_packagesDir).listSync().whereType<Directory>(),
  ].map((d) => Directory('${d.path}/lib')).where((d) => d.existsSync());

  for (final root in roots) {
    final files = root
        .listSync(recursive: true)
        .whereType<File>()
        .where((f) => f.path.endsWith('.dart') || f.path.endsWith('.arb'));
    for (final file in files) {
      final lines = file.readAsLinesSync();
      for (var i = 0; i < lines.length; i++) {
        if (_emoji.hasMatch(lines[i])) {
          yield '${file.path}:${i + 1}: emoji is not allowed in application UI';
        }
      }
    }
  }
}

Map<String, Object?> _readArb(File file) =>
    (jsonDecode(file.readAsStringSync()) as Map).cast<String, Object?>();

Set<String> _messageKeys(Map<String, Object?> arb) =>
    arb.keys.where((key) => !key.startsWith('@')).toSet();

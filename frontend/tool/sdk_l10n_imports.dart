// Run from an app directory after `intl_utils:generate`. Routes the generated
// code's intl imports through package:localization, as the SDK packages do.
import 'dart:io';

void main() {
  final files = Directory('lib/generated')
      .listSync(recursive: true)
      .whereType<File>()
      .where((file) => file.path.endsWith('.dart'));

  for (final file in files) {
    var localizationImported = false;
    final lines = <String>[];
    for (final line in file.readAsLinesSync()) {
      if (line.startsWith("import 'package:intl/")) {
        if (!localizationImported) {
          lines.add("import 'package:localization/exports.dart';");
          localizationImported = true;
        }
      } else if (line == "import 'package:flutter/material.dart';") {
        lines.add("import 'package:material_ui/material_ui.dart';");
      } else {
        lines.add(line);
      }
    }
    file.writeAsStringSync('${lines.join('\n')}\n');
  }
}

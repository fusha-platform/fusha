import 'package:material_ui/material_ui.dart';

import '../../../di/injection_container.dart';
import '../../../models/config.dart';
import '../../../models/text_styles.dart';

InputDecoration authInputDecoration({
  required Color borderColor,
  required String label,
}) =>
    InputDecoration(
      focusedBorder: OutlineInputBorder(
        borderSide: BorderSide(color: borderColor),
        borderRadius: const BorderRadius.all(Radius.circular(10.0)),
      ),
      border: OutlineInputBorder(
        borderSide: BorderSide(color: borderColor),
        borderRadius: const BorderRadius.all(Radius.circular(10.0)),
      ),
      enabledBorder: OutlineInputBorder(
        borderSide: BorderSide(color: borderColor),
        borderRadius: const BorderRadius.all(Radius.circular(10.0)),
      ),
      errorBorder: OutlineInputBorder(
        borderSide: BorderSide(color: sl<Config>().theme!.red1),
        borderRadius: const BorderRadius.all(Radius.circular(10.0)),
      ),
      errorStyle: const TextStyle(height: 0),
      labelText: label,
      labelStyle: t8w400.copyWith(color: sl<Config>().theme!.grey4),
    );

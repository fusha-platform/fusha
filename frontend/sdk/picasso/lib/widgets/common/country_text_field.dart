import 'package:material_ui/material_ui.dart';

import 'main_text_field.dart';

class CountryTextField extends MainTextField {
  const CountryTextField({
    super.key,
    required super.hint,
    super.controller,
    super.keyboardType,
    super.textAlign = TextAlign.left,
    super.textAlignVertical = TextAlignVertical.center,
    super.textDirection = TextDirection.ltr,
    super.textInputAction,
    super.onEditingComplete,
    super.prefixIcon,
    super.suffixIconConstraints = const BoxConstraints(
      minWidth: 20,
      minHeight: kMinInteractiveDimension,
    ),
    super.prefixIconConstraints = const BoxConstraints(
      minWidth: 20,
      minHeight: kMinInteractiveDimension,
    ),
    super.focusNode,
  });
}

import 'package:material_ui/material_ui.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/text_styles.dart';

import '../../di/injection_container.dart';

class TitleWithDropDown extends StatelessWidget {
  final String textTitle;
  final String? hint;
  final TextStyle? textTtileStyle;
  final List<DropdownMenuItem<dynamic>>? items;
  final Function(dynamic)? onChanged;
  final bool isOpen;
  final dynamic value;
  final bool hasError;
  final String? errorMessage;
  final void Function()? onTap;
  final TextStyle? hintStyle;
  final Color? fillColor;
  final Color? bgColor;
  final Color? dropdownColor;
  final bool isRTL;
  final Color? iconColor;

  const TitleWithDropDown({
    super.key,
    required this.textTitle,
    this.hint,
    this.items,
    this.onChanged,
    this.isOpen = false,
    this.textTtileStyle,
    this.value,
    this.hasError = false,
    this.errorMessage,
    this.onTap,
    this.hintStyle,
    this.fillColor,
    this.bgColor,
    this.dropdownColor,
    this.isRTL = false,
    this.iconColor,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final fieldTextColor = isDark ? sl<Config>().theme!.superWhite : sl<Config>().theme!.black;
    final menuBackgroundColor = isDark ? sl<Config>().theme!.black : sl<Config>().theme!.superWhite;

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (textTitle.isNotEmpty) ...[
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 5),
            child: Text(
              textTitle,
              textAlign: TextAlign.start,
              style: textTtileStyle ??
                  t8w600.copyWith(
                    fontWeight: FontWeight.w700,
                    color: sl<Config>().theme!.customerColor,
                  ),
            ),
          ),
          const SizedBox(
            height: 10,
          ),
        ],
        Container(
          padding: const EdgeInsets.symmetric(
            horizontal: 8,
          ),
          height: 48,
          decoration: BoxDecoration(
            color: bgColor,
            border: Border.all(
              color: hasError ? sl<Config>().theme!.red6 : sl<Config>().theme!.grey17,
            ),
            borderRadius: BorderRadius.circular(12),
          ),
          child: DropdownButtonFormField(
            items: items,
            isExpanded: true,
            onTap: onTap,
            onChanged: onChanged,
            decoration: InputDecoration(
              border: InputBorder.none,
              // Explicit false so the app-wide InputDecorationTheme (which
              // fills text fields with a grey background) doesn't leak in
              // through applyDefaults() and double up with the Container
              // border above.
              filled: fillColor != null,
              fillColor: fillColor,
            ),
            initialValue: value,
            // Unstyled DropdownMenuItem children inherit this, so the
            // closed field and the open menu stay readable in both themes.
            style: t8w500.copyWith(color: fieldTextColor),
            dropdownColor: dropdownColor ?? menuBackgroundColor,
            hint: Text(
              hint ?? '',
              style: hintStyle ??
                  t8w700.copyWith(
                    color: sl<Config>().theme!.lightSteelBlue,
                  ),
            ),
            borderRadius: BorderRadius.circular(12),
            icon: Icon(
              isOpen
                  ? Icons.keyboard_arrow_up
                  : isRTL
                      ? Icons.keyboard_arrow_left
                      : Icons.keyboard_arrow_right,
              color: iconColor ?? fieldTextColor,
            ),
          ),
        ),
        if (hasError && errorMessage != null)
          Padding(
            padding: const EdgeInsets.all(10),
            child: Text(
              errorMessage ?? '',
              style: t9w500.copyWith(color: sl<Config>().theme!.red6),
            ),
          ),
      ],
    );
  }
}

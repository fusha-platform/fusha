import 'package:material_ui/material_ui.dart';
import 'package:picasso/models/text_styles.dart';

import '../../di/injection_container.dart';
import '../../models/config.dart';

class MainTextField extends StatelessWidget {
  final FocusNode? focusNode;
  final String hint;
  final Widget? bottom;
  final TextEditingController? controller;
  final Widget? requiredIndicator;
  final bool isRequired;
  final bool obscureText;
  final int? maxLines;
  final double radius;
  final Color? fillColor;
  final TextAlign textAlign;
  final VoidCallback? onEditingComplete;
  final TextAlignVertical? textAlignVertical;
  final TextDirection? textDirection;
  final TextInputAction? textInputAction;
  final TextInputType? keyboardType;
  final TextStyle? hintStyle;
  final bool? enabledTextField;
  final Widget? suffixIcon;
  final Widget? prefixIcon;
  final BoxConstraints? suffixIconConstraints;
  final BoxConstraints? prefixIconConstraints;
  final EdgeInsetsGeometry? contentPadding;
  final void Function()? onTap;
  final InputDecoration? decoration;
  final TextStyle? textFieldStyle;
  final bool? filled;
  final Color? focusedBorderColor;
  final Color? borderColor;
  final bool hasError;
  final String? errorMessage;
  final void Function(String)? onChanged;
  final void Function(String)? onSubmitted;
  final void Function(PointerDownEvent)? onTapOutside;
  final InputBorder? border;
  final InputBorder? focusedBorder;

  const MainTextField({
    super.key,
    this.focusNode,
    required this.hint,
    this.bottom,
    this.controller,
    this.isRequired = false,
    this.requiredIndicator,
    this.obscureText = false,
    this.maxLines = 1,
    this.radius = 6,
    this.fillColor,
    this.textAlign = TextAlign.start,
    this.onEditingComplete,
    this.textAlignVertical,
    this.textDirection,
    this.textInputAction,
    this.keyboardType,
    this.hintStyle,
    this.enabledTextField,
    this.suffixIcon,
    this.prefixIcon,
    this.suffixIconConstraints,
    this.prefixIconConstraints,
    this.contentPadding,
    this.onTap,
    this.decoration,
    this.textFieldStyle,
    this.filled,
    this.borderColor,
    this.focusedBorderColor,
    this.hasError = false,
    this.errorMessage,
    this.onChanged,
    this.onSubmitted,
    this.onTapOutside,
    this.border,
    this.focusedBorder,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        Directionality(
          textDirection: textDirection ?? Directionality.of(context),
          child: TextField(
            style: textFieldStyle,
            enabled: enabledTextField ?? true,
            controller: controller,
            focusNode: focusNode,
            onEditingComplete: onEditingComplete,
            textInputAction: textInputAction,
            maxLines: maxLines,
            obscureText: obscureText,
            textAlign: textAlign,
            keyboardType: keyboardType,
            onTap: onTap,
            textAlignVertical: textAlignVertical,
            decoration: decoration ??
                InputDecoration(
                  contentPadding: contentPadding,
                  filled: filled,
                  fillColor: fillColor,
                  isDense: true,
                  hintText: hint,
                  hintStyle: hintStyle ??
                      t8w700.copyWith(
                        color: sl<Config>().theme!.lightSteelBlue,
                      ),
                  focusedBorder: focusedBorder ??
                      OutlineInputBorder(
                        borderSide: BorderSide(
                          width: 1,
                          color: focusedBorderColor ?? sl<Config>().theme!.lightBlueSky,
                        ),
                        borderRadius: const BorderRadius.all(
                          Radius.circular(12),
                        ),
                      ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: const BorderRadius.all(Radius.circular(12)),
                    borderSide: BorderSide(
                      width: 1,
                      color: borderColor ?? sl<Config>().theme!.grey2,
                    ),
                  ),
                  border: border ??
                      OutlineInputBorder(
                        borderRadius: const BorderRadius.all(
                          Radius.circular(12),
                        ),
                      ),
                  prefixIcon: prefixIcon,
                  suffixIcon: suffixIcon,
                  errorText: hasError ? errorMessage : null,
                  errorStyle: t9w500.copyWith(color: sl<Config>().theme!.red6),
                  errorBorder: OutlineInputBorder(
                    borderRadius: const BorderRadius.all(
                      Radius.circular(12),
                    ),
                    borderSide: BorderSide(
                      color: sl<Config>().theme!.red6,
                    ),
                  ),
                ),
            onChanged: onChanged,
            onSubmitted: onSubmitted,
            onTapOutside: onTapOutside,
          ),
        ),
        if (bottom != null)
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: 15),
              bottom!,
            ],
          ),
      ],
    );
  }
}

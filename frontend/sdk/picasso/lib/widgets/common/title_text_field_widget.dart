import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/text_styles.dart';
import 'package:picasso/widgets/common/main_text_form_field.dart';

import '../../di/injection_container.dart';

class TitleWithTextField extends StatelessWidget {
  final bool? enabledTextField;
  final String textTitle;
  final TextStyle? textTtileStyle;
  final TextStyle? hintStyle;
  final String textFiledHint;
  final FocusNode? focusNode;
  final Color? focusedBorderColor;
  final Color? borderColor;
  final TextEditingController? controller;
  final TextInputType? keyboardType;
  final int maxLines;
  final Widget? prefixIcon;
  final Widget? suffixIcon;
  final bool hasError;
  final String? errorMessage;
  final TextInputAction? textInputAction;
  final FormFieldValidator<String>? validator;
  final bool obscureText;
  final void Function(String)? onChanged;
  final void Function()? onEditingComplete;
  final void Function(String)? onFieldSubmitted;
  final Color? fillColor;
  final bool? filled;
  final TextAlign textAlign;
  final void Function()? onTap;
  final int? maxLength;
  final TextDirection? textDirection;
  final EdgeInsetsGeometry? titlePadding;
  final EdgeInsetsGeometry? contentPadding;
  final List<TextInputFormatter>? inputFormatters;

  const TitleWithTextField({
    super.key,
    this.enabledTextField,
    required this.textTitle,
    required this.textFiledHint,
    this.textTtileStyle,
    this.hintStyle,
    this.focusNode,
    this.focusedBorderColor,
    this.borderColor,
    this.controller,
    this.keyboardType,
    this.maxLines = 1,
    this.prefixIcon,
    this.suffixIcon,
    this.hasError = false,
    this.errorMessage,
    this.textInputAction,
    this.validator,
    this.obscureText = false,
    this.onChanged,
    this.onEditingComplete,
    this.onFieldSubmitted,
    this.fillColor,
    this.filled,
    this.textAlign = TextAlign.start,
    this.onTap,
    this.maxLength,
    this.textDirection,
    this.titlePadding,
    this.contentPadding,
    this.inputFormatters,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (textTitle.isNotEmpty) ...[
          Padding(
            padding: titlePadding ?? const EdgeInsets.symmetric(horizontal: 5),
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
        MainTextFormField(
          textDirection: textDirection,
          enabledTextField: enabledTextField,
          textAlign: textAlign,
          obscureText: obscureText,
          focusNode: focusNode,
          controller: controller,
          validator: validator,
          keyboardType: keyboardType,
          maxLines: maxLines,
          textInputAction: textInputAction,
          onTap: onTap,
          onChanged: onChanged,
          onEditingComplete: onEditingComplete,
          onFieldSubmitted: onFieldSubmitted,
          maxLength: maxLength,
          inputFormatters: inputFormatters,
          decoration: InputDecoration(
            filled: filled,
            fillColor: fillColor,
            isDense: true,
            contentPadding: contentPadding,
            hintText: textFiledHint,
            hintStyle: hintStyle ??
                t8w700.copyWith(
                  color: sl<Config>().theme!.lightSteelBlue,
                ),
            focusedBorder: OutlineInputBorder(
              borderSide: BorderSide(
                width: 1,
                color: focusedBorderColor ?? sl<Config>().theme!.lightBlueSky,
              ),
              borderRadius: const BorderRadius.all(
                Radius.circular(12),
              ),
            ),
            border: OutlineInputBorder(
              borderRadius: const BorderRadius.all(
                Radius.circular(12),
              ),
              borderSide: BorderSide(
                width: 1,
                color: borderColor ?? sl<Config>().theme!.grey17,
              ),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: const BorderRadius.all(
                Radius.circular(12),
              ),
              borderSide: BorderSide(
                width: 1,
                color: borderColor ?? sl<Config>().theme!.grey17,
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
          containerPadding: const EdgeInsets.symmetric(
            horizontal: 15,
          ),
        ),
      ],
    );
  }
}

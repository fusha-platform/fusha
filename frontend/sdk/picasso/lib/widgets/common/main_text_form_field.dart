import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

class MainTextFormField extends StatefulWidget {
  final TextStyle? style;
  final FocusNode? focusNode;
  final Widget? bottom;
  final TextEditingController? controller;
  final AutovalidateMode? autovalidateMode;
  final FormFieldValidator<String>? validator;
  final InputDecoration? decoration;
  final Widget? requiredIndicator;
  final bool isRequired;
  final bool obscureText;
  final int? maxLines;
  final double radius;
  final Color? fillColor;
  final String obscuringCharacter;
  final TextAlign textAlign;
  final VoidCallback? onEditingComplete;
  final TextAlignVertical? textAlignVertical;
  final TextDirection? textDirection;
  final TextInputAction? textInputAction;
  final TextInputType? keyboardType;
  final String? hintText;
  final TextStyle? hintStyle;
  final bool? enabledTextField;
  final Widget? suffixIcon;
  final Widget? prefixIcon;
  final BoxConstraints? suffixIconConstraints;
  final BoxConstraints? prefixIconConstraints;
  final EdgeInsetsGeometry? contentPadding;
  final EdgeInsetsGeometry? containerPadding;
  final void Function()? onTap;
  final ValueChanged<String>? onChanged;
  final void Function(String)? onFieldSubmitted;
  final void Function(PointerDownEvent)? onTapOutside;
  final int? maxLength;
  final Color? focusColor;
  final Color? focusErrorColor;
  final Color? cursorColor;
  final List<TextInputFormatter>? inputFormatters;

  const MainTextFormField({
    super.key,
    this.style,
    this.focusNode,
    this.autovalidateMode,
    this.decoration,
    this.validator,
    this.obscuringCharacter = '•',
    this.onChanged,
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
    this.hintText,
    this.hintStyle,
    this.enabledTextField,
    this.suffixIcon,
    this.prefixIcon,
    this.suffixIconConstraints,
    this.prefixIconConstraints,
    this.contentPadding,
    this.containerPadding,
    this.onTap,
    this.onFieldSubmitted,
    this.onTapOutside,
    this.maxLength,
    this.focusColor,
    this.focusErrorColor,
    this.cursorColor,
    this.inputFormatters,
  });

  @override
  State<MainTextFormField> createState() => _MainTextFormFieldState();
}

class _MainTextFormFieldState extends State<MainTextFormField> {
  late TextDirection _currentTextDirection;
  bool _isInitialized = false;

  @override
  void initState() {
    super.initState();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_isInitialized) {
      _currentTextDirection = widget.textDirection ?? _getInitialTextDirection();
      _isInitialized = true;
    }
  }

  @override
  void dispose() {
    super.dispose();
  }

  TextDirection _getInitialTextDirection() {
    return Directionality.of(context);
  }

  @override
  Widget build(BuildContext context) {
    InputDecoration finalDecoration = widget.decoration ??
        InputDecoration(
          filled: widget.fillColor != null,
          fillColor: widget.fillColor,
          focusColor: widget.focusColor,
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(widget.radius),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(widget.radius),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(widget.radius),
            borderSide: BorderSide(
              color: widget.focusColor ?? Colors.blue,
            ),
          ),
          focusedErrorBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(widget.radius),
            borderSide: BorderSide(
              color: widget.focusErrorColor ?? Colors.red,
            ),
          ),
          hintStyle: widget.hintStyle,
          hintText: widget.hintText,
          prefixIcon: widget.prefixIcon,
          suffixIcon: widget.suffixIcon,
          contentPadding: widget.contentPadding,
        );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        TextFormField(
          textDirection: _currentTextDirection,
          enabled: widget.enabledTextField ?? true,
          controller: widget.controller,
          autovalidateMode: widget.autovalidateMode,
          inputFormatters: widget.inputFormatters,
          focusNode: widget.focusNode,
          onEditingComplete: widget.onEditingComplete,
          textInputAction: widget.textInputAction,
          maxLines: widget.maxLines,
          maxLength: widget.maxLength,
          obscureText: widget.obscureText,
          textAlign: widget.textAlign,
          keyboardType: widget.keyboardType,
          onTap: widget.onTap,
          textAlignVertical: widget.textAlignVertical,
          decoration: finalDecoration,
          validator: widget.validator,
          obscuringCharacter: widget.obscuringCharacter,
          style: widget.style,
          onChanged: (text) {
            if (text.length > 3) {
              final newDirection = _getTextDirection(text);
              if (newDirection != null && newDirection != _currentTextDirection) {
                final selection = widget.controller?.selection; // save cursor
                setState(
                  () {
                    _currentTextDirection = newDirection;
                  },
                );
                if (widget.controller != null && selection != null) {
                  widget.controller!.selection = selection;
                }
              }
            }
            widget.onChanged?.call(text);
          },
          onFieldSubmitted: widget.onFieldSubmitted,
          onTapOutside: widget.onTapOutside ?? _handleTapOutside,
          cursorColor: widget.cursorColor,
        ),
        if (widget.bottom != null)
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: 15),
              widget.bottom!,
            ],
          ),
      ],
    );
  }

  void _handleTapOutside(PointerDownEvent event) {
    if (widget.focusNode != null) {
      widget.focusNode!.unfocus();
    } else {
      FocusManager.instance.primaryFocus?.unfocus();
    }
  }

  static final _firstLetter = RegExp(r'\p{L}', unicode: true);
  static final _rtlLetter = RegExp(r'[֐-ࣿיִ-﷿ﹰ-﻿]');

  // Direction follows the first letter; leading spaces, punctuation, digits,
  // accented Latin or emoji must not flip pasted text to RTL. Null = keep current.
  TextDirection? _getTextDirection(String text) {
    final letter = _firstLetter.firstMatch(text)?.group(0);
    if (letter == null) return null;
    return _rtlLetter.hasMatch(letter) ? TextDirection.rtl : TextDirection.ltr;
  }
}

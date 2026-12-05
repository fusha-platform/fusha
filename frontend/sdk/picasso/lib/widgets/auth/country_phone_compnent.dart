import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/extenstions/country_code_to_flag.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/widgets/common/flux_image.dart';

import '../../models/text_styles.dart';
import '../common/main_text_form_field.dart';

class CountryPhoneField extends StatelessWidget {
  final TextEditingController? phoneController;
  final String countryCode;
  final String? flagImage;
  final String textTitle;
  final GlobalKey<FormState> formKey;
  final FocusNode? phoneFoucsNode;
  final String? textFiledHint;
  final bool hasError;
  final String? errorMessage;
  final TextInputAction? textInputAction;
  final FormFieldValidator<String>? validator;
  final Color? bgColor;
  final void Function(String)? onFieldSubmitted;
  final TextDirection? textDirection;
  final String? countryLetters;

  const CountryPhoneField({
    super.key,
    required this.phoneController,
    this.countryCode = "+966",
    this.flagImage,
    required this.formKey,
    required this.textTitle,
    this.phoneFoucsNode,
    this.textFiledHint,
    this.hasError = false,
    this.errorMessage,
    this.textInputAction,
    this.validator,
    this.bgColor,
    this.onFieldSubmitted,
    this.textDirection,
    this.countryLetters,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(
            horizontal: 5,
            vertical: 10,
          ),
          child: Directionality(
            textDirection: Directionality.of(context),
            child: Text(
              textTitle,
              textAlign: TextAlign.start,
              style: t8w600.copyWith(
                fontWeight: FontWeight.w700,
                color: sl<Config>().theme!.customerColor,
              ),
            ),
          ),
        ),
        Directionality(
          textDirection: TextDirection.ltr,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.start,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 15,
                  vertical: 16,
                ),
                decoration: BoxDecoration(
                  color: bgColor ?? sl<Config>().theme!.white0,
                  boxShadow: [
                    BoxShadow(
                      color: sl<Config>().theme!.grey11.withValues(alpha: 0.35),
                      spreadRadius: 0,
                      blurRadius: 11,
                      offset: const Offset(0, 4),
                    ),
                  ],
                  border: Border.all(
                    color: sl<Config>().theme!.grey0,
                    width: 1,
                  ),
                  borderRadius: const BorderRadius.all(
                    Radius.circular(
                      12,
                    ),
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    if (countryLetters != null)
                      Text(
                        countryLetters!.toFlagEmoji(),
                        style: TextStyle(fontSize: 14),
                      ),
                    flagImage != null
                        ? FluxImage(
                            image: flagImage!,
                            height: 20,
                            width: 20,
                          )
                        : const SizedBox(),
                    const SizedBox(width: 5),
                    Text(
                      countryCode,
                      style: t8w700.copyWith(
                        color: sl<Config>().theme!.customerColor,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 16),
              Flexible(
                child: MainTextFormField(
                  textDirection: TextDirection.ltr,
                  controller: phoneController,
                  focusNode: phoneFoucsNode,
                  onFieldSubmitted: onFieldSubmitted,
                  textInputAction: TextInputAction.next,
                  autovalidateMode: AutovalidateMode.onUserInteraction,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  validator: validator,
                  maxLength: 9,
                  decoration: InputDecoration(
                    isDense: true,
                    hintText: textFiledHint,
                    contentPadding: const EdgeInsets.symmetric(vertical: 15, horizontal: 8),
                    hintStyle: t8w700.copyWith(
                      color: sl<Config>().theme!.lightSteelBlue,
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderSide: BorderSide(
                        width: 1,
                        color: hasError ? sl<Config>().theme!.red6 : sl<Config>().theme!.lightBlueSky,
                      ),
                      borderRadius: const BorderRadius.all(
                        Radius.circular(
                          12,
                        ),
                      ),
                    ),
                    border: OutlineInputBorder(
                      borderRadius: const BorderRadius.all(
                        Radius.circular(
                          12,
                        ),
                      ),
                      borderSide: BorderSide(
                        width: 1,
                        color: hasError ? sl<Config>().theme!.red6 : sl<Config>().theme!.grey17,
                      ),
                    ),
                    errorText: hasError ? errorMessage : null,
                  ),
                  keyboardType: TextInputType.phone,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

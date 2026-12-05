import 'package:material_ui/material_ui.dart';
import 'package:keyboard_actions/keyboard_actions.dart';
import 'package:localization/generated/l10n.dart';
import '../../di/injection_container.dart';
import '../../models/config.dart';
import '../../models/text_styles.dart';
import '../common/main_text_form_field.dart';
import '../common/flux_image.dart';
import 'decoration/auth_input_decoration.dart';

class MobileLoginComponent extends StatefulWidget {
  final TextEditingController identifierController;
  final TextEditingController passwordController;
  final bool hasError;
  final String countryCode;
  final String? flagImage;
  final GlobalKey<FormState> formKey;

  const MobileLoginComponent({
    super.key,
    required this.identifierController,
    required this.passwordController,
    this.hasError = false,
    this.countryCode = "+966",
    this.flagImage,
    required this.formKey,
  });

  @override
  State<MobileLoginComponent> createState() => _MobileLoginComponentState();
}

class _MobileLoginComponentState extends State<MobileLoginComponent> {
  bool _obscureText = true;
  bool _showVisibilityIcon = false;

  final FocusNode mobileFN = FocusNode();
  final FocusNode passwordFN = FocusNode();

  @override
  Widget build(BuildContext context) {
    Color borderColor = widget.hasError ? sl<Config>().theme!.red1 : sl<Config>().theme!.grey5;

    return KeyboardActions(
      doneText: Translate.current.done,
      child: Form(
        key: widget.formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 17),
                  decoration: BoxDecoration(
                    border: Border.all(color: sl<Config>().theme!.grey5),
                    borderRadius: const BorderRadius.all(Radius.circular(10)),
                  ),
                  child: Row(
                    children: [
                      widget.flagImage != null ? FluxImage(image: widget.flagImage!, height: 12.12, width: 16) : const SizedBox(),
                      const SizedBox(width: 5),
                      Text(
                        widget.countryCode,
                        style: TextStyle(color: sl<Config>().theme!.grey0),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: MainTextFormField(
                    controller: widget.identifierController,
                    focusNode: mobileFN,
                    textInputAction: TextInputAction.next,
                    autovalidateMode: AutovalidateMode.onUserInteraction,
                    style: t8w600.copyWith(color: sl<Config>().theme!.black),
                    decoration: authInputDecoration(
                      borderColor: borderColor,
                      label: Translate.current.username,
                    ),
                    keyboardType: TextInputType.phone,
                    validator: (value) {
                      bool valueIsEmpty = value?.isEmpty ?? true;
                      if (valueIsEmpty) {
                        return '';
                      }
                      return null;
                    },
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            MainTextFormField(
              controller: widget.passwordController,
              focusNode: passwordFN,
              textInputAction: TextInputAction.done,
              autovalidateMode: AutovalidateMode.onUserInteraction,
              obscureText: _obscureText,
              style: t8w600.copyWith(color: sl<Config>().theme!.superBlack),
              obscuringCharacter: '●',
              keyboardType: TextInputType.visiblePassword,
              decoration: authInputDecoration(
                borderColor: borderColor,
                label: Translate.current.password,
              ).copyWith(
                suffixIcon: _showVisibilityIcon
                    ? IconButton(
                        icon: Icon(_obscureText ? Icons.visibility_off : Icons.visibility, color: sl<Config>().theme!.grey4),
                        onPressed: () {
                          setState(() {
                            _obscureText = !_obscureText;
                          });
                        },
                      )
                    : null,
              ),
              onChanged: (val) {
                setState(() {
                  if (val.isNotEmpty) {
                    _showVisibilityIcon = true;
                  } else {
                    _showVisibilityIcon = false;
                  }
                });
              },
              validator: (value) {
                bool valueIsEmpty = value?.isEmpty ?? true;
                if (valueIsEmpty) {
                  return '';
                }
                return null;
              },
            ),
          ],
        ),
      ),
    );
  }
}

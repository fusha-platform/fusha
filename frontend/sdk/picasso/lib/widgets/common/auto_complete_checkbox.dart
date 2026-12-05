import 'package:material_ui/material_ui.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/text_styles.dart';
import 'package:picasso/widgets/common/general_button.dart';

import 'custom_checkbox_list_tile.dart';

class AutoCompleteCheckBox extends StatelessWidget {
  const AutoCompleteCheckBox({
    super.key,
    required this.autoCompleteDate,
    required this.checkedItems,
    required this.checkBoxOnChanged,
    required this.onPressedButton,
    required this.onPressedClear,
    required this.childCutomerButton,
    required this.childTextButton,
    this.onEditingComplete,
    this.onTapOutside,
    this.textFiledOnSubmitted,
    this.visibleButton = true,
    this.hintText,
    this.hintStyle,
    this.isLangLTR = true,
    this.suffixIcon,
  });

  final List<String> autoCompleteDate;

  final List<bool> checkedItems;

  final void Function(bool?, int index)? checkBoxOnChanged;

  final void Function()? onPressedButton;

  final void Function()? onPressedClear;

  final Widget childCutomerButton;

  final Widget childTextButton;

  final void Function()? onEditingComplete;

  final void Function(PointerDownEvent)? onTapOutside;

  final void Function(String)? textFiledOnSubmitted;

  final bool visibleButton;

  final String? hintText;

  final TextStyle? hintStyle;

  final bool isLangLTR;

  final Widget? suffixIcon;

  static final OutlineInputBorder _defaultFieldBorder = OutlineInputBorder(
    borderRadius: BorderRadius.circular(6),
    borderSide: BorderSide(color: sl<Config>().theme!.grey4),
  );
  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Autocomplete(
          optionsBuilder: (textController) {
            if (textController.text.isEmpty) {
              return const Iterable<String>.empty();
            }
            return autoCompleteDate;
          },
          fieldViewBuilder: (context, textController, focusNode, onFieldSubmitted) {
            return TextFormField(
              controller: textController,
              focusNode: focusNode,
              keyboardType: TextInputType.text,
              decoration: InputDecoration(
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 10,
                ),
                suffixIcon: suffixIcon,
                hintText: hintText,
                hintStyle: hintStyle ??
                    t7w400.copyWith(
                      color: sl<Config>().theme!.grey0,
                    ),
                border: _defaultFieldBorder,
                enabledBorder: _defaultFieldBorder,
                errorBorder: _defaultFieldBorder.copyWith(
                  borderSide: BorderSide(color: sl<Config>().theme!.red1),
                ),
              ),
              onEditingComplete: onEditingComplete,
              onTapOutside: onTapOutside,
              onFieldSubmitted: textFiledOnSubmitted,
            );
          },
          optionsViewBuilder: (
            context,
            Function(String) onSelected,
            options,
          ) {
            return Container(
              margin: EdgeInsets.only(
                right: isLangLTR ? 20 : 0,
                left: isLangLTR ? 0 : 20,
                top: 5,
              ),
              child: Column(
                // need to shrank warp Material
                mainAxisSize: MainAxisSize.min,
                children: [
                  Material(
                    // Required for optionsViewBuilder
                    color: sl<Config>().theme!.white0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8.0),
                      side: BorderSide(
                        color: sl<Config>().theme!.grey0,
                      ),
                    ),
                    child: Column(
                      // include contenet
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Container(
                          height: 300,
                          padding: const EdgeInsets.only(bottom: 5),
                          child: ListView.builder(
                            scrollDirection: Axis.vertical,
                            itemBuilder: (context, idx) {
                              return Container(
                                padding: const EdgeInsets.symmetric(vertical: 5),
                                height: 60,
                                child: CustomCheckboxListTile(
                                  scale: 1.15,
                                  title: Text(
                                    autoCompleteDate[idx],
                                    style: t7w400,
                                  ),
                                  value: checkedItems[idx],
                                  onChanged: (bool? value) {
                                    checkBoxOnChanged!(value, idx);
                                  },
                                  tileColor: checkedItems[idx] == true ? sl<Config>().theme!.grey12 : null,
                                  visualDensity: VisualDensity.compact,
                                  activeColor: sl<Config>().theme!.blue1,
                                ),
                              );
                            },
                            itemCount: options.length,
                          ),
                        ),
                        Divider(
                          height: 2,
                          thickness: 2,
                          color: sl<Config>().theme!.grey5,
                        ),
                        const SizedBox(
                          height: 10,
                        ),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 10),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              GeneralButton(
                                width: 200,
                                onPressed: onPressedButton,
                                child: childCutomerButton,
                              ),
                              TextButton(
                                onPressed: onPressedClear,
                                child: childTextButton,
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(
                          height: 10,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            );
          },
        ),
      ],
    );
  }
}

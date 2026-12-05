import 'package:material_ui/material_ui.dart';
import 'package:picasso/widgets/common/flux_image.dart';

import '../../di/injection_container.dart';
import '../../models/config.dart';
import '../../models/text_styles.dart';
import '../../utils/images_linker.dart';

class SearchField extends StatelessWidget {
  final TextEditingController? controller;
  final ValueChanged<String>? onChanged;
  final String hintText;
  final TextStyle? hintStyle;
  final Widget? prefixIcon;
  final FocusNode? focusNode;
  final int? hintMaxLines;

  const SearchField({
    super.key,
    this.controller,
    this.onChanged,
    required this.hintText,
    this.hintStyle,
    this.prefixIcon,
    this.focusNode,
    this.hintMaxLines,
  });

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      onChanged: onChanged,
      focusNode: focusNode,
      decoration: InputDecoration(
        hintText: hintText,
        hintMaxLines: hintMaxLines,
        hintStyle: hintStyle ??
            t8w400.copyWith(
              color: sl<Config>().theme!.lightSteelBlue,
            ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(
            color: sl<Config>().theme!.grey10,
          ),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(
            color: sl<Config>().theme!.lightBlueSky,
          ),
        ),
        focusColor: sl<Config>().theme!.lightBlueSky,
        filled: true,
        fillColor: sl<Config>().theme!.grey7,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 12,
          vertical: 5,
        ),
        prefixIcon: prefixIcon ??
            FluxImage(
              image: ImagesLinker.instance.search,
              fit: BoxFit.scaleDown,
              color: sl<Config>().theme!.lightSteelBlue,
            ),
        suffixIcon: (controller?.text.isEmpty ?? true)
            ? null
            : IconButton(
                icon: const Icon(Icons.close),
                onPressed: () {
                  controller?.text = '';
                  if (onChanged != null) {
                    onChanged!('');
                  }
                },
              ),
      ),
    );
  }
}

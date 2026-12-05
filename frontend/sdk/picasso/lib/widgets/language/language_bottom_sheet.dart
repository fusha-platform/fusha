import 'package:material_ui/material_ui.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/generated/l10n.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/text_styles.dart';
import 'package:picasso/widgets/bottom_sheets/notched_bottom_sheet/show_notched_bottom_sheet.dart';
import 'package:route_navigator/route_navigator.dart';

void showLanguageBottomSheet({
  required void Function(String)? onLanguageChange,
  required String selectedLanguage,
}) {
  Color activeColor = sl<Config>().theme!.customerColor;

  showNotchedBottomSheet(
    image: const Icon(
      Icons.language,
      size: 30,
    ),
    child: (_) => Padding(
      padding: EdgeInsetsGeometry.only(
        bottom: MediaQuery.of(sl<RouteNavigator>().getContext()).padding.bottom + 20,
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        spacing: 10,
        children: [
          RadioGroup(
            groupValue: selectedLanguage,
            onChanged: (value) {
              onLanguageChange!(value ?? '');
            },
            child: RadioListTile<String>(
              activeColor: activeColor,
              title: Text(
                'العربية',
                style: t7w500,
              ),
              value: 'ar',
            ),
          ),
          RadioGroup(
            groupValue: selectedLanguage,
            onChanged: (value) {
              onLanguageChange!(value ?? '');
            },
            child: RadioListTile<String>(
              activeColor: activeColor,
              title: Text(
                'English',
                style: t7w500,
              ),
              value: 'en',
            ),
          ),
        ],
      ),
    ),
    title: Text(
      PicassoL10n.current.language,
      style: t7w500ButtonTextStyle,
    ),
  );
}

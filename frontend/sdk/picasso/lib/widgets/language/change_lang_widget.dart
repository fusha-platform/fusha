import 'package:material_ui/material_ui.dart';
import 'language_bottom_sheet.dart';

class ChangeLangWidget extends StatelessWidget {
  final Function(String value) onLanguageChanged;
  final String selectedLanguage;

  const ChangeLangWidget({
    super.key,
    required this.onLanguageChanged,
    required this.selectedLanguage,
  });

  @override
  Widget build(BuildContext context) {
    return IconButton(
      visualDensity: VisualDensity.compact,
      icon: const Icon(Icons.language),
      onPressed: () => changeLanguageHandler(
        onLanguageChanged: onLanguageChanged,
        selectedLanguage: selectedLanguage,
      ),
    );
  }
}

void changeLanguageHandler({
  required Function(String value) onLanguageChanged,
  String? selectedLanguage,
}) {
  showLanguageBottomSheet(
    selectedLanguage: selectedLanguage ?? '',
    onLanguageChange: (value) {
      onLanguageChanged(value);
    },
  );
}

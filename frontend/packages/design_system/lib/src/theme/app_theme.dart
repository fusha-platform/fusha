import 'package:material_ui/material_ui.dart';

import '../foundation/colors/app_color_scheme.dart';
import '../foundation/colors/app_colors.dart';
import '../foundation/seasons/app_season.dart';
import '../foundation/seasons/app_season_palette.dart';
import 'app_component_themes.dart';
import 'app_typography.dart';
import 'extensions/app_colors_extension.dart';

abstract final class AppTheme {
  AppTheme._();

  static ThemeData light({required Locale locale, AppSeason? season}) {
    final s = season ?? .current();
    return _buildTheme(
      brightness: .light,
      colorScheme: AppColorScheme.light(s),
      backgroundColor: AppSeasonPalette.of(
        s,
        .light,
      ).wash(AppColors.lightBackground),
      locale: locale,
      colorsExtension: .light(s),
    );
  }

  static ThemeData dark({required Locale locale, AppSeason? season}) {
    final s = season ?? .current();
    return _buildTheme(
      brightness: .dark,
      colorScheme: AppColorScheme.dark(s),
      backgroundColor: AppSeasonPalette.of(
        s,
        .dark,
      ).wash(AppColors.darkBackground),
      locale: locale,
      colorsExtension: .dark(s),
    );
  }

  static ThemeData _buildTheme({
    required Brightness brightness,
    required ColorScheme colorScheme,
    required Color backgroundColor,
    required Locale locale,
    required AppColorsExtension colorsExtension,
  }) {
    final textTheme = AppTypography.build(locale);
    final label = textTheme.labelLarge!;
    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: backgroundColor,
      textTheme: textTheme,
      extensions: [colorsExtension],
      pageTransitionsTheme: AppComponentThemes.pageTransitions,
      filledButtonTheme: AppComponentThemes.filledButton(label),
      elevatedButtonTheme: AppComponentThemes.elevatedButton(label),
      outlinedButtonTheme: AppComponentThemes.outlinedButton(
        colorScheme,
        label,
      ),
      textButtonTheme: AppComponentThemes.textButton(label),
      inputDecorationTheme: AppComponentThemes.inputDecoration(
        colorScheme,
        colorsExtension,
      ),
      cardTheme: AppComponentThemes.card(colorScheme, colorsExtension),
      appBarTheme: AppComponentThemes.appBar(colorScheme, colorsExtension),
      dialogTheme: AppComponentThemes.dialog(colorScheme, colorsExtension),
      bottomSheetTheme: AppComponentThemes.bottomSheet(colorsExtension),
      chipTheme: AppComponentThemes.chip(colorScheme, colorsExtension),
      navigationBarTheme: AppComponentThemes.navigationBar(
        colorScheme,
        colorsExtension,
      ),
      navigationRailTheme: AppComponentThemes.navigationRail(
        colorScheme,
        colorsExtension,
      ),
      tabBarTheme: AppComponentThemes.tabBar(colorScheme),
      snackBarTheme: AppComponentThemes.snackBar(colorScheme),
      dividerTheme: AppComponentThemes.divider(colorScheme),
      listTileTheme: AppComponentThemes.listTile(colorScheme),
      switchTheme: AppComponentThemes.switchTheme(colorScheme),
      checkboxTheme: AppComponentThemes.checkbox(colorScheme),
    );
  }
}

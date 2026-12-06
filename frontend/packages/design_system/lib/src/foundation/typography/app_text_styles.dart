import 'package:material_ui/material_ui.dart';

import 'app_font_weights.dart';

abstract final class AppTextStyles {
  AppTextStyles._();

  static const _tabular = [FontFeature.tabularFigures()];

  static TextTheme build({required String fontFamily, required bool isArabic}) {
    final double boost = isArabic ? 1 : 0;
    final double headingHeight = isArabic ? 1.45 : 1.25;
    final double bodyHeight = isArabic ? 1.65 : 1.5;
    final double labelHeight = isArabic ? 1.4 : 1.3;
    final double displayTracking = isArabic ? 0 : -0.4;
    final double headlineTracking = isArabic ? 0 : -0.2;
    final double labelTracking = isArabic ? 0 : 0.1;

    TextStyle style(
      double size,
      FontWeight weight,
      double height, {
      double letterSpacing = 0,
      List<FontFeature>? features,
    }) => TextStyle(
      fontFamily: fontFamily,
      package: 'design_system',
      fontSize: size,
      fontWeight: weight,
      height: height,
      letterSpacing: letterSpacing,
      fontFeatures: features,
    );

    return TextTheme(
      displayLarge: style(
        36 + boost,
        AppFontWeights.bold,
        headingHeight,
        letterSpacing: displayTracking,
      ),
      displayMedium: style(
        30 + boost,
        AppFontWeights.bold,
        headingHeight,
        letterSpacing: displayTracking,
      ),
      displaySmall: style(
        26 + boost,
        AppFontWeights.bold,
        headingHeight,
        letterSpacing: displayTracking,
      ),
      headlineLarge: style(
        24 + boost,
        AppFontWeights.semiBold,
        headingHeight,
        letterSpacing: headlineTracking,
      ),
      headlineMedium: style(
        20 + boost,
        AppFontWeights.semiBold,
        headingHeight,
        letterSpacing: headlineTracking,
      ),
      headlineSmall: style(
        18 + boost,
        AppFontWeights.semiBold,
        headingHeight,
        letterSpacing: headlineTracking,
      ),
      titleLarge: style(16 + boost, AppFontWeights.semiBold, headingHeight),
      titleMedium: style(14 + boost, AppFontWeights.medium, headingHeight),
      titleSmall: style(13 + boost, AppFontWeights.medium, headingHeight),
      bodyLarge: style(16 + boost, AppFontWeights.regular, bodyHeight),
      bodyMedium: style(14 + boost, AppFontWeights.regular, bodyHeight),
      bodySmall: style(12 + boost, AppFontWeights.regular, bodyHeight),
      labelLarge: style(
        14 + boost,
        AppFontWeights.semiBold,
        labelHeight,
        letterSpacing: labelTracking,
        features: _tabular,
      ),
      labelMedium: style(
        12 + boost,
        AppFontWeights.medium,
        labelHeight,
        letterSpacing: labelTracking,
        features: _tabular,
      ),
      labelSmall: style(
        11 + boost,
        AppFontWeights.medium,
        labelHeight,
        letterSpacing: labelTracking,
        features: _tabular,
      ),
    );
  }
}

import 'package:material_ui/material_ui.dart';

import '../seasons/app_season.dart';
import '../seasons/app_season_palette.dart';
import 'app_colors.dart';

abstract final class AppColorScheme {
  AppColorScheme._();

  static ColorScheme light(AppSeason season) {
    final p = AppSeasonPalette.of(season, .light);
    return ColorScheme(
      brightness: .light,
      primary: AppColors.navy,
      onPrimary: Colors.white,
      primaryContainer: const Color(0xFFDCE8F5),
      onPrimaryContainer: const Color(0xFF0B2A47),
      secondary: p.secondary,
      onSecondary: Colors.white,
      secondaryContainer: p.secondaryContainer,
      onSecondaryContainer: p.onSecondaryContainer,
      tertiary: p.tertiary,
      onTertiary: Colors.white,
      tertiaryContainer: p.tertiaryContainer,
      onTertiaryContainer: p.onTertiaryContainer,
      error: AppColors.lightError,
      onError: Colors.white,
      errorContainer: const Color(0xFFFDE8E8),
      onErrorContainer: const Color(0xFF7A1D1D),
      surface: AppColors.lightSurface,
      onSurface: AppColors.lightText,
      onSurfaceVariant: AppColors.lightTextSecondary,
      outline: const Color(0xFF7C8A9C),
      outlineVariant: p.wash(const Color(0xFFE2E8F0)),
      surfaceContainerLowest: Colors.white,
      surfaceContainerLow: p.wash(AppColors.lightBackground),
      surfaceContainer: p.wash(const Color(0xFFEEF2F6)),
      surfaceContainerHigh: p.wash(const Color(0xFFE6ECF2)),
      surfaceContainerHighest: p.wash(const Color(0xFFDDE5EC)),
      inverseSurface: AppColors.lightText,
      onInverseSurface: AppColors.darkText,
      inversePrimary: AppColors.darkPrimary,
    );
  }

  static ColorScheme dark(AppSeason season) {
    final p = AppSeasonPalette.of(season, .dark);
    return ColorScheme(
      brightness: .dark,
      primary: AppColors.darkPrimary,
      onPrimary: const Color(0xFF0B2A47),
      primaryContainer: const Color(0xFF1A4A66),
      onPrimaryContainer: const Color(0xFFD6EBFF),
      secondary: p.secondary,
      onSecondary: AppColors.darkBackground,
      secondaryContainer: p.secondaryContainer,
      onSecondaryContainer: p.onSecondaryContainer,
      tertiary: p.tertiary,
      onTertiary: AppColors.darkBackground,
      tertiaryContainer: p.tertiaryContainer,
      onTertiaryContainer: p.onTertiaryContainer,
      error: AppColors.darkError,
      onError: AppColors.darkBackground,
      errorContainer: const Color(0xFF3A1F24),
      onErrorContainer: const Color(0xFFFFD6D6),
      surface: p.wash(AppColors.darkSurface),
      onSurface: AppColors.darkText,
      onSurfaceVariant: AppColors.darkTextSecondary,
      outline: const Color(0xFF6B7C8E),
      outlineVariant: p.wash(const Color(0xFF344454)),
      surfaceContainerLowest: p.wash(const Color(0xFF0D151D)),
      surfaceContainerLow: p.wash(const Color(0xFF142029)),
      surfaceContainer: p.wash(AppColors.darkSurface),
      surfaceContainerHigh: p.wash(AppColors.darkElevated),
      surfaceContainerHighest: p.wash(const Color(0xFF2B3E50)),
      inverseSurface: AppColors.darkText,
      onInverseSurface: AppColors.lightText,
      inversePrimary: AppColors.navy,
    );
  }
}

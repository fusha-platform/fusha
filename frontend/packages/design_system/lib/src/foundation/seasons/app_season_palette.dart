import 'package:material_ui/material_ui.dart';

import 'app_season.dart';

@immutable
class AppSeasonPalette {
  const AppSeasonPalette({
    required this.tint,
    required this.secondary,
    required this.secondaryContainer,
    required this.onSecondaryContainer,
    required this.tertiary,
    required this.tertiaryContainer,
    required this.onTertiaryContainer,
  });

  final Color tint;
  final Color secondary;
  final Color secondaryContainer;
  final Color onSecondaryContainer;
  final Color tertiary;
  final Color tertiaryContainer;
  final Color onTertiaryContainer;

  Color wash(Color base, [double amount = 0.06]) =>
      Color.lerp(base, tint, amount)!;

  static AppSeasonPalette of(AppSeason season, Brightness brightness) {
    final palettes = brightness == .light ? _light : _dark;
    return palettes[season]!;
  }

  // Spring: almond blossom and new green. Summer: sea and sun.
  // Autumn: olive groves and pomegranate. Winter: rain and citrus.
  static const Map<AppSeason, AppSeasonPalette> _light = {
    .spring: AppSeasonPalette(
      tint: Color(0xFF7BBF6A),
      secondary: Color(0xFF9C2F6B),
      secondaryContainer: Color(0xFFF9DDEC),
      onSecondaryContainer: Color(0xFF5E0F3B),
      tertiary: Color(0xFF5B45A8),
      tertiaryContainer: Color(0xFFE6DFFA),
      onTertiaryContainer: Color(0xFF2E1F6B),
    ),
    .summer: AppSeasonPalette(
      tint: Color(0xFF2A9DB0),
      secondary: Color(0xFF0A6F8A),
      secondaryContainer: Color(0xFFD0EEF7),
      onSecondaryContainer: Color(0xFF053F51),
      tertiary: Color(0xFFA54B06),
      tertiaryContainer: Color(0xFFFFE3CC),
      onTertiaryContainer: Color(0xFF7A3500),
    ),
    .autumn: AppSeasonPalette(
      tint: Color(0xFFD9A25B),
      secondary: Color(0xFF666511),
      secondaryContainer: Color(0xFFEDEBC0),
      onSecondaryContainer: Color(0xFF3A3A05),
      tertiary: Color(0xFFA13A1F),
      tertiaryContainer: Color(0xFFFAD9CF),
      onTertiaryContainer: Color(0xFF5C1706),
    ),
    .winter: AppSeasonPalette(
      tint: Color(0xFF8FB4D9),
      secondary: Color(0xFF2A6A85),
      secondaryContainer: Color(0xFFD6EAF3),
      onSecondaryContainer: Color(0xFF0E3A4D),
      tertiary: Color(0xFF8F5200),
      tertiaryContainer: Color(0xFFFFE2B8),
      onTertiaryContainer: Color(0xFF4D2B00),
    ),
  };

  static const Map<AppSeason, AppSeasonPalette> _dark = {
    .spring: AppSeasonPalette(
      tint: Color(0xFF4F9B47),
      secondary: Color(0xFFF29BC8),
      secondaryContainer: Color(0xFF5E1F40),
      onSecondaryContainer: Color(0xFFFFD8EA),
      tertiary: Color(0xFFC3B2F5),
      tertiaryContainer: Color(0xFF3D3068),
      onTertiaryContainer: Color(0xFFE8E0FF),
    ),
    .summer: AppSeasonPalette(
      tint: Color(0xFF1F8EA0),
      secondary: Color(0xFF45C0E0),
      secondaryContainer: Color(0xFF0F4456),
      onSecondaryContainer: Color(0xFFC4EEFA),
      tertiary: Color(0xFFFFA866),
      tertiaryContainer: Color(0xFF5A3A14),
      onTertiaryContainer: Color(0xFFFFE3CC),
    ),
    .autumn: AppSeasonPalette(
      tint: Color(0xFFB5733A),
      secondary: Color(0xFFC9CA6B),
      secondaryContainer: Color(0xFF3F4014),
      onSecondaryContainer: Color(0xFFEFF0BC),
      tertiary: Color(0xFFFF9A7A),
      tertiaryContainer: Color(0xFF6B2512),
      onTertiaryContainer: Color(0xFFFFDDD2),
    ),
    .winter: AppSeasonPalette(
      tint: Color(0xFF4F7FB0),
      secondary: Color(0xFF7CC3E3),
      secondaryContainer: Color(0xFF174B63),
      onSecondaryContainer: Color(0xFFD2EEFA),
      tertiary: Color(0xFFFFC27A),
      tertiaryContainer: Color(0xFF5C3A08),
      onTertiaryContainer: Color(0xFFFFE6C2),
    ),
  };
}

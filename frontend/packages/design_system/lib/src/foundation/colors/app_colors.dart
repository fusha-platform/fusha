import 'package:material_ui/material_ui.dart';

abstract final class AppColors {
  AppColors._();

  // Brand Colors
  static const Color navy = .new(0xFF123B62);
  static const Color teal = .new(0xFF12B8A6);
  static const Color orange = .new(0xFFFF9B54);

  // Light Theme
  static const Color lightBackground = .new(0xFFF5F7FA);
  static const Color lightSurface = .new(0xFFFFFFFF);
  static const Color lightText = .new(0xFF182433);

  // Dark Theme
  static const Color darkBackground = .new(0xFF101923);
  static const Color darkSurface = .new(0xFF192633);
  static const Color darkElevated = .new(0xFF223342);
  static const Color darkText = .new(0xFFF5F7FA);

  // Semantic Colors
  static const Color lightSuccess = .new(0xFF0D7348);
  static const Color lightError = .new(0xFFBD2E2E);
  static const Color lightWarning = .new(0xFF955300);
  static const Color lightInfo = .new(0xFF1657D6);
  static const Color darkSuccess = .new(0xFF4DD39A);
  static const Color darkError = .new(0xFFFF7A7A);
  static const Color darkWarning = .new(0xFFF5B54A);
  static const Color darkInfo = .new(0xFF6FA3FF);

  // Brand tints that keep contrast on each theme's surfaces
  static const Color lightSecondary = .new(0xFF0B7A6E);
  static const Color lightTertiary = .new(0xFFB4540A);
  static const Color darkPrimary = .new(0xFF8DBBE8);
  static const Color darkSecondary = .new(0xFF2CC9B6);
  static const Color darkTertiary = .new(0xFFFFA866);

  // Neutrals
  static const Color lightTextSecondary = .new(0xFF5B6B7F);
  static const Color darkTextSecondary = .new(0xFFADB9C5);
}

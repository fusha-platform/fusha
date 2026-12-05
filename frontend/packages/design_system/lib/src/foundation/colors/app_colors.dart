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
  static const Color success = .new(0xFF16A36A);
  static const Color error = .new(0xFFDC4545);
  static const Color warning = .new(0xFFFF9B54);
  static const Color info = .new(0xFF1657D6);
}

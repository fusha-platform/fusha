import 'dart:ui';

extension ThemeExtension on String {
  Color toColor() {
    String color = '0x${replaceAll('#', 'FF')}';

    return Color(int.parse(color));
  }
}

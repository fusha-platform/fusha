import 'package:material_ui/material_ui.dart';

abstract final class AppComponentThemes {
  AppComponentThemes._();

  static const elevatedButton = ElevatedButtonThemeData(
    style: ButtonStyle(
      elevation: WidgetStatePropertyAll(0),
      minimumSize: WidgetStatePropertyAll(Size(double.infinity, 48)),
      shape: WidgetStatePropertyAll(
        RoundedRectangleBorder(borderRadius: .all(.circular(12))),
      ),
    ),
  );

  static const outlinedButton = OutlinedButtonThemeData(
    style: ButtonStyle(
      minimumSize: WidgetStatePropertyAll(Size(double.infinity, 48)),
      shape: WidgetStatePropertyAll(
        RoundedRectangleBorder(borderRadius: .all(.circular(12))),
      ),
    ),
  );

  static const textButton = TextButtonThemeData(
    style: ButtonStyle(
      minimumSize: WidgetStatePropertyAll(Size(0, 44)),
      shape: WidgetStatePropertyAll(
        RoundedRectangleBorder(borderRadius: .all(.circular(8))),
      ),
    ),
  );

  static const inputDecoration = InputDecorationTheme(
    filled: true,
    border: OutlineInputBorder(borderRadius: .all(.circular(12))),
    enabledBorder: OutlineInputBorder(borderRadius: .all(.circular(12))),
    focusedBorder: OutlineInputBorder(borderRadius: .all(.circular(12))),
    errorBorder: OutlineInputBorder(borderRadius: .all(.circular(12))),
    focusedErrorBorder: OutlineInputBorder(borderRadius: .all(.circular(12))),
    contentPadding: .symmetric(horizontal: 16, vertical: 14),
  );

  static const card = CardThemeData(
    elevation: 0,
    margin: .zero,
    clipBehavior: .antiAlias,
  );
}

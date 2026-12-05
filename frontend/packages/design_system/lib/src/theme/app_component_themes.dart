import 'package:material_ui/material_ui.dart';

import '../foundation/radius/app_radius.dart';
import '../foundation/spacing/app_spacing.dart';
import '../foundation/typography/app_font_weights.dart';
import 'extensions/app_colors_extension.dart';

abstract final class AppComponentThemes {
  AppComponentThemes._();

  static const _buttonShape = WidgetStatePropertyAll<OutlinedBorder>(
    RoundedRectangleBorder(borderRadius: .all(.circular(AppRadius.md))),
  );
  static const _buttonText = WidgetStatePropertyAll<TextStyle>(
    TextStyle(fontWeight: AppFontWeights.semiBold),
  );

  static FilledButtonThemeData filledButton() => const FilledButtonThemeData(
    style: ButtonStyle(
      elevation: WidgetStatePropertyAll(0),
      minimumSize: WidgetStatePropertyAll(Size(0, 48)),
      shape: _buttonShape,
      textStyle: _buttonText,
    ),
  );

  static ElevatedButtonThemeData elevatedButton() =>
      const ElevatedButtonThemeData(
        style: ButtonStyle(
          elevation: WidgetStatePropertyAll(0),
          minimumSize: WidgetStatePropertyAll(Size(0, 48)),
          shape: _buttonShape,
          textStyle: _buttonText,
        ),
      );

  static OutlinedButtonThemeData outlinedButton(ColorScheme scheme) =>
      OutlinedButtonThemeData(
        style: ButtonStyle(
          minimumSize: const WidgetStatePropertyAll(Size(0, 48)),
          shape: _buttonShape,
          textStyle: _buttonText,
          side: WidgetStateProperty.resolveWith(
            (states) => BorderSide(
              color: states.contains(WidgetState.disabled)
                  ? scheme.outlineVariant
                  : scheme.outline,
            ),
          ),
        ),
      );

  static TextButtonThemeData textButton() => const TextButtonThemeData(
    style: ButtonStyle(
      minimumSize: WidgetStatePropertyAll(Size(0, 44)),
      shape: WidgetStatePropertyAll(
        RoundedRectangleBorder(borderRadius: .all(.circular(AppRadius.sm))),
      ),
      textStyle: _buttonText,
    ),
  );

  static InputDecorationTheme inputDecoration(
    ColorScheme scheme,
    AppColorsExtension colors,
  ) {
    OutlineInputBorder border(Color color, [double width = 1]) =>
        OutlineInputBorder(
          borderRadius: .circular(AppRadius.md),
          borderSide: BorderSide(color: color, width: width),
        );

    return InputDecorationTheme(
      filled: true,
      fillColor: colors.surface,
      border: border(scheme.outline),
      enabledBorder: border(scheme.outline),
      focusedBorder: border(scheme.primary, 2),
      errorBorder: border(scheme.error),
      focusedErrorBorder: border(scheme.error, 2),
      disabledBorder: border(scheme.outlineVariant),
      hintStyle: TextStyle(color: colors.secondaryText),
      contentPadding: const .symmetric(
        horizontal: AppSpacing.md,
        vertical: AppSpacing.sm + 2,
      ),
    );
  }

  static CardThemeData card(ColorScheme scheme, AppColorsExtension colors) =>
      CardThemeData(
        elevation: 0,
        margin: .zero,
        clipBehavior: .antiAlias,
        color: colors.surface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: .circular(AppRadius.lg),
          side: BorderSide(color: scheme.outlineVariant),
        ),
      );

  static AppBarTheme appBar(ColorScheme scheme, AppColorsExtension colors) =>
      AppBarTheme(
        elevation: 0,
        scrolledUnderElevation: 0,
        backgroundColor: colors.background,
        foregroundColor: scheme.onSurface,
        surfaceTintColor: Colors.transparent,
        shape: Border(bottom: BorderSide(color: scheme.outlineVariant)),
      );

  static DialogThemeData dialog(
    ColorScheme scheme,
    AppColorsExtension colors,
  ) => DialogThemeData(
    backgroundColor: colors.surface,
    surfaceTintColor: Colors.transparent,
    elevation: 0,
    shape: RoundedRectangleBorder(
      borderRadius: .circular(AppRadius.xl),
      side: BorderSide(color: scheme.outlineVariant),
    ),
  );

  static BottomSheetThemeData bottomSheet(AppColorsExtension colors) =>
      BottomSheetThemeData(
        backgroundColor: colors.surface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        showDragHandle: false,
        shape: const RoundedRectangleBorder(
          borderRadius: .vertical(top: .circular(AppRadius.xl)),
        ),
      );

  static ChipThemeData chip(ColorScheme scheme, AppColorsExtension colors) =>
      ChipThemeData(
        backgroundColor: colors.surface,
        selectedColor: scheme.primaryContainer,
        side: BorderSide(color: scheme.outlineVariant),
        labelStyle: TextStyle(color: scheme.onSurface),
        shape: const StadiumBorder(),
      );

  static NavigationBarThemeData navigationBar(
    ColorScheme scheme,
    AppColorsExtension colors,
  ) => NavigationBarThemeData(
    backgroundColor: colors.surface,
    surfaceTintColor: Colors.transparent,
    elevation: 0,
    indicatorColor: scheme.primaryContainer,
  );

  static NavigationRailThemeData navigationRail(
    ColorScheme scheme,
    AppColorsExtension colors,
  ) => NavigationRailThemeData(
    backgroundColor: colors.surface,
    elevation: 0,
    indicatorColor: scheme.primaryContainer,
  );

  static TabBarThemeData tabBar(ColorScheme scheme) => TabBarThemeData(
    labelColor: scheme.primary,
    unselectedLabelColor: scheme.onSurfaceVariant,
    indicatorColor: scheme.primary,
    dividerColor: scheme.outlineVariant,
  );

  static SnackBarThemeData snackBar(ColorScheme scheme) => SnackBarThemeData(
    behavior: .floating,
    backgroundColor: scheme.inverseSurface,
    contentTextStyle: TextStyle(color: scheme.onInverseSurface),
    shape: RoundedRectangleBorder(borderRadius: .circular(AppRadius.md)),
  );

  static DividerThemeData divider(ColorScheme scheme) =>
      DividerThemeData(color: scheme.outlineVariant, thickness: 1, space: 1);

  static ListTileThemeData listTile(ColorScheme scheme) => ListTileThemeData(
    iconColor: scheme.onSurfaceVariant,
    shape: RoundedRectangleBorder(borderRadius: .circular(AppRadius.md)),
  );

  static SwitchThemeData switchTheme(ColorScheme scheme) => SwitchThemeData(
    trackOutlineColor: WidgetStateProperty.resolveWith(
      (states) => states.contains(WidgetState.selected)
          ? Colors.transparent
          : scheme.outline,
    ),
  );

  static CheckboxThemeData checkbox(ColorScheme scheme) => CheckboxThemeData(
    side: WidgetStateBorderSide.resolveWith(
      (states) => states.contains(WidgetState.selected)
          ? BorderSide.none
          : BorderSide(color: scheme.outline, width: 2),
    ),
    shape: RoundedRectangleBorder(borderRadius: .circular(AppRadius.xs)),
  );

  static const pageTransitions = PageTransitionsTheme(
    builders: {
      TargetPlatform.android: FadeForwardsPageTransitionsBuilder(),
      TargetPlatform.windows: FadeForwardsPageTransitionsBuilder(),
      TargetPlatform.macOS: FadeForwardsPageTransitionsBuilder(),
      TargetPlatform.linux: FadeForwardsPageTransitionsBuilder(),
    },
  );
}

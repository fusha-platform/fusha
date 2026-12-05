import 'package:material_ui/material_ui.dart';

import '../../foundation/motion/app_motion.dart';
import '../../foundation/motion/app_motion_curves.dart';
import '../../foundation/motion/app_motion_durations.dart';
import '../../foundation/radius/app_radius.dart';
import 'app_button_size.dart';
import 'app_button_type.dart';

class AppButton extends StatelessWidget {
  const AppButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.type = .primary,
    this.size = .medium,
    this.icon,
    this.isLoading = false,
    this.isExpanded = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final AppButtonType type;
  final AppButtonSize size;
  final IconData? icon;
  final bool isLoading;
  final bool isExpanded;

  double get _height {
    return switch (size) {
      .small => 36,
      .medium => 48,
      .large => 56,
    };
  }

  double get _horizontalPadding {
    return switch (size) {
      .small => 12,
      .medium => 16,
      .large => 24,
    };
  }

  double get _iconSize {
    return switch (size) {
      .small => 16,
      .medium => 18,
      .large => 20,
    };
  }

  double get _fontSize {
    return switch (size) {
      .small => 12,
      .medium => 14,
      .large => 16,
    };
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    final buttonStyle = ButtonStyle(
      minimumSize: WidgetStatePropertyAll(
        Size(isExpanded ? double.infinity : 0, _height),
      ),
      padding: WidgetStatePropertyAll(
        .symmetric(horizontal: _horizontalPadding),
      ),
      shape: WidgetStatePropertyAll(
        RoundedRectangleBorder(borderRadius: .circular(AppRadius.md)),
      ),
      animationDuration: AppMotion.duration(context, AppMotionDurations.normal),
      textStyle: WidgetStatePropertyAll(
        theme.textTheme.labelLarge?.copyWith(
          fontSize: _fontSize,
          fontWeight: .w600,
          height: 1.2,
        ),
      ),
    );

    final foregroundColor = switch (type) {
      .primary => colorScheme.onPrimary,
      .secondary => colorScheme.onSecondaryContainer,
      .outlined || .text => colorScheme.primary,
    };

    final content = _buildContent(
      context: context,
      foregroundColor: foregroundColor,
    );

    final effectiveOnPressed = isLoading ? null : onPressed;

    final Widget button = switch (type) {
      .primary => FilledButton(
        onPressed: effectiveOnPressed,
        style: buttonStyle,
        child: content,
      ),
      .secondary => FilledButton(
        onPressed: effectiveOnPressed,
        style: buttonStyle.copyWith(
          backgroundColor: WidgetStatePropertyAll(
            colorScheme.secondaryContainer,
          ),
          foregroundColor: WidgetStatePropertyAll(
            colorScheme.onSecondaryContainer,
          ),
        ),
        child: content,
      ),
      .outlined => OutlinedButton(
        onPressed: effectiveOnPressed,
        style: buttonStyle,
        child: content,
      ),
      .text => TextButton(
        onPressed: effectiveOnPressed,
        style: buttonStyle,
        child: content,
      ),
    };

    return button;
  }

  Widget _buildContent({
    required BuildContext context,
    required Color foregroundColor,
  }) {
    return AnimatedSwitcher(
      duration: AppMotion.duration(context, AppMotionDurations.fast),
      switchInCurve: AppMotion.curve(context, AppMotionCurves.enter),
      child: Row(
        key: ValueKey(isLoading),
        mainAxisSize: .min,
        mainAxisAlignment: .center,
        children: [
          if (isLoading)
            SizedBox(
              width: _iconSize,
              height: _iconSize,
              child: CircularProgressIndicator(
                strokeWidth: 2,
                color: IconTheme.of(context).color ?? foregroundColor,
              ),
            )
          else if (icon != null)
            Icon(icon, size: _iconSize),
          if (isLoading || icon != null) const SizedBox(width: 8),
          Text(label, maxLines: 1, overflow: .ellipsis),
        ],
      ),
    );
  }
}

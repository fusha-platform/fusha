import 'package:material_ui/material_ui.dart';

import '../../foundation/radius/app_radius.dart';
import '../../theme/extensions/app_theme_extensions.dart';
import 'app_chip_type.dart';

class AppChip extends StatelessWidget {
  final String label;
  final AppChipType type;
  final IconData? icon;
  final Color? backgroundColor;
  final Color? foregroundColor;
  final EdgeInsetsGeometry padding;
  final double fontSize;
  final double iconSize;

  const AppChip({
    super.key,
    required this.label,
    this.type = .neutral,
    this.icon,
    this.backgroundColor,
    this.foregroundColor,
    this.padding = const .symmetric(horizontal: 12, vertical: 6),
    this.fontSize = 12,
    this.iconSize = 14,
  });

  Color _backgroundColor(BuildContext context) {
    final colors = context.appColors;

    return backgroundColor ??
        switch (type) {
          .primary => Theme.of(
            context,
          ).colorScheme.primary.withValues(alpha: 0.12),
          .secondary => Theme.of(
            context,
          ).colorScheme.secondary.withValues(alpha: 0.12),
          .success => colors.success.withValues(alpha: 0.12),
          .warning => colors.warning.withValues(alpha: 0.12),
          .error => colors.error.withValues(alpha: 0.12),
          .info => colors.info.withValues(alpha: 0.12),
          .neutral => colors.elevatedSurface,
        };
  }

  Color _foregroundColor(BuildContext context) {
    final colors = context.appColors;

    return foregroundColor ??
        switch (type) {
          .primary => Theme.of(context).colorScheme.primary,
          .secondary => Theme.of(context).colorScheme.secondary,
          .success => colors.success,
          .warning => colors.warning,
          .error => colors.error,
          .info => colors.info,
          .neutral => colors.primaryText,
        };
  }

  @override
  Widget build(BuildContext context) {
    final foreground = _foregroundColor(context);

    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: _backgroundColor(context),
        borderRadius: .circular(AppRadius.full),
      ),
      child: Row(
        mainAxisSize: .min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: iconSize, color: foreground),
            const SizedBox(width: 6),
          ],
          Text(
            label,
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
              fontSize: fontSize,
              color: foreground,
              fontWeight: .w500,
            ),
          ),
        ],
      ),
    );
  }
}

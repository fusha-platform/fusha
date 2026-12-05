import 'package:design_system/src/components/badges/app_badge_type.dart';
import 'package:design_system/src/theme/extensions/app_theme_extensions.dart';
import 'package:material_ui/material_ui.dart';

class AppBadge extends StatelessWidget {
  const AppBadge({
    super.key,
    required this.label,
    this.type = .neutral,
    this.icon,
    this.backgroundColor,
    this.foregroundColor,
    this.padding = const .symmetric(horizontal: 10, vertical: 5),
    this.fontSize = 12,
    this.iconSize = 14,
  });

  final String label;
  final AppBadgeType type;
  final IconData? icon;
  final Color? backgroundColor;
  final Color? foregroundColor;
  final EdgeInsetsGeometry padding;
  final double fontSize;
  final double iconSize;

  Color _foregroundColor(BuildContext context) {
    if (foregroundColor != null) return foregroundColor!;

    final colors = context.appColors;
    final scheme = Theme.of(context).colorScheme;

    return switch (type) {
      .primary => scheme.primary,
      .secondary => scheme.secondary,
      .success => colors.success,
      .warning => colors.warning,
      .error => colors.error,
      .info => colors.info,
      .neutral => colors.secondaryText,
    };
  }

  @override
  Widget build(BuildContext context) {
    final foreground = _foregroundColor(context);

    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: backgroundColor ?? foreground.withValues(alpha: 0.12),
        borderRadius: .circular(999),
      ),
      child: Row(
        mainAxisSize: .min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: iconSize, color: foreground),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
              color: foreground,
              fontSize: fontSize,
              fontWeight: .w600,
            ),
          ),
        ],
      ),
    );
  }
}

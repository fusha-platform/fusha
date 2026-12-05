import 'package:material_ui/material_ui.dart';

import '../../foundation/motion/app_motion.dart';
import '../../foundation/motion/app_motion_curves.dart';
import '../../foundation/motion/app_motion_durations.dart';
import '../../foundation/radius/app_radius.dart';
import '../../theme/extensions/app_theme_extensions.dart';
import 'app_dialog_type.dart';

class AppDialog extends StatelessWidget {
  const AppDialog({
    super.key,
    required this.title,
    this.description,
    this.type = .info,
    this.icon,
    this.content,
    this.actions,
    this.showCloseButton = false,
  });

  final String title;
  final String? description;
  final AppDialogType type;
  final IconData? icon;
  final Widget? content;
  final Widget? actions;
  final bool showCloseButton;

  /// Opens a dialog with the shared soft transition.
  static Future<T?> show<T>({
    required BuildContext context,
    required WidgetBuilder builder,
    bool barrierDismissible = true,
  }) {
    final duration = AppMotion.duration(context, AppMotionDurations.medium);

    return showGeneralDialog<T>(
      context: context,
      barrierDismissible: barrierDismissible,
      barrierLabel: MaterialLocalizations.of(context).modalBarrierDismissLabel,
      barrierColor: Colors.black54,
      transitionDuration: duration,
      pageBuilder: (dialogContext, animation, secondaryAnimation) {
        return SafeArea(child: Builder(builder: builder));
      },
      transitionBuilder: (context, animation, secondaryAnimation, child) {
        final curve = AppMotion.curve(context, AppMotionCurves.enter);

        final curvedAnimation = CurvedAnimation(
          parent: animation,
          curve: curve,
        );

        return FadeTransition(
          opacity: curvedAnimation,
          child: ScaleTransition(
            scale: Tween<double>(begin: 0.96, end: 1).animate(curvedAnimation),
            child: child,
          ),
        );
      },
    );
  }

  Color _getTypeColor(BuildContext context) {
    final colors = context.appColors;

    return switch (type) {
      .info => colors.info,
      .success => colors.success,
      .warning => colors.warning,
      .error => colors.error,
    };
  }

  IconData get _typeIcon {
    return switch (type) {
      .info => Icons.info_outline_rounded,
      .success => Icons.check_circle_outline_rounded,
      .warning => Icons.warning_amber_rounded,
      .error => Icons.error_outline_rounded,
    };
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = context.appColors;
    final typeColor = _getTypeColor(context);

    return Dialog(
      backgroundColor: colors.surface,
      surfaceTintColor: Colors.transparent,
      insetPadding: const .symmetric(horizontal: 24, vertical: 24),
      shape: RoundedRectangleBorder(borderRadius: .circular(AppRadius.xxl)),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 420),
        child: SingleChildScrollView(
          padding: const .all(24),
          child: Column(
            mainAxisSize: .min,
            crossAxisAlignment: .start,
            children: [
              Row(
                crossAxisAlignment: .start,
                children: [
                  Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(
                      color: typeColor.withValues(alpha: 0.12),
                      borderRadius: .circular(AppRadius.md),
                    ),
                    alignment: .center,
                    child: Icon(icon ?? _typeIcon, color: typeColor, size: 24),
                  ),
                  const Spacer(),
                  if (showCloseButton)
                    IconButton(
                      onPressed: () => Navigator.of(context).maybePop(),
                      tooltip: MaterialLocalizations.of(
                        context,
                      ).closeButtonTooltip,
                      icon: const Icon(Icons.close_rounded),
                      visualDensity: .compact,
                    ),
                ],
              ),
              const SizedBox(height: 20),
              Text(
                title,
                style: theme.textTheme.titleLarge?.copyWith(
                  color: colors.primaryText,
                  fontWeight: .w600,
                ),
              ),
              if (description != null) ...[
                const SizedBox(height: 8),
                Text(
                  description!,
                  style: theme.textTheme.bodyMedium?.copyWith(
                    color: colors.secondaryText,
                    height: 1.5,
                  ),
                ),
              ],
              if (content != null) ...[const SizedBox(height: 20), content!],
              if (actions != null) ...[const SizedBox(height: 24), actions!],
            ],
          ),
        ),
      ),
    );
  }
}

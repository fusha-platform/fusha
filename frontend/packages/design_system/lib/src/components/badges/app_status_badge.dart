import 'package:design_system/src/components/badges/app_badge.dart';
import 'package:design_system/src/components/badges/app_badge_type.dart';
import 'package:material_ui/material_ui.dart';

enum AppStatus { active, pending, rejected, inactive, completed }

class AppStatusBadge extends StatelessWidget {
  const AppStatusBadge({
    super.key,
    required this.label,
    required this.status,
    this.icon,
  });

  final String label;
  final AppStatus status;
  final IconData? icon;

  AppBadgeType get _badgeType {
    return switch (status) {
      .active => .success,
      .pending => .warning,
      .rejected => .error,
      .inactive => .neutral,
      .completed => .info,
    };
  }

  @override
  Widget build(BuildContext context) {
    return AppBadge(label: label, type: _badgeType, icon: icon);
  }
}

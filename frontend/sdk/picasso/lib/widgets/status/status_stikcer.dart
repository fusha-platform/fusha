import 'package:material_ui/material_ui.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/text_styles.dart';

class StatusSticker extends StatelessWidget {
  final String status;
  final Color? backgroundColor;
  final TextStyle? style;
  final EdgeInsetsGeometry? padding;
  final List<BoxShadow>? boxShadow;
  final BorderRadiusGeometry? borderRadius;

  const StatusSticker({
    super.key,
    required this.status,
    this.backgroundColor,
    this.style,
    this.padding,
    this.boxShadow,
    this.borderRadius,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: padding ?? const EdgeInsets.symmetric(vertical: 6, horizontal: 12),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(12),
        boxShadow: boxShadow ??
            [
              BoxShadow(
                color: sl<Config>().theme!.black.withValues(alpha: 0.1),
                offset: const Offset(2, 2),
                blurRadius: 4,
              ),
            ],
      ),
      child: Text(
        status,
        style: style ?? t7w500,
        softWrap: true,
        textAlign: TextAlign.center,
      ),
    );
  }
}

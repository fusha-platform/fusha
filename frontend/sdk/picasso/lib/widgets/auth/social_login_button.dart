import 'package:material_ui/material_ui.dart';

import '../../di/injection_container.dart';
import '../../models/config.dart';

class SocialLoginButton extends StatelessWidget {
  final double radius;
  final Widget icon;
  final String title;
  final TextStyle? titleStyle;
  final VoidCallback? onTap;

  const SocialLoginButton({
    super.key,
    this.radius = 10,
    required this.icon,
    required this.title,
    this.titleStyle,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(radius),
        side: BorderSide(
          width: 1,
          color: sl<Config>().theme!.grey0,
        ),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(radius),
        child: Padding(
          padding: const EdgeInsets.all(18.0),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                title,
                style: titleStyle ??
                    TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w400,
                      color: sl<Config>().theme!.black.withValues(alpha: 0.87),
                    ),
              ),
              SizedBox(
                height: 25,
                width: 25,
                child: icon,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

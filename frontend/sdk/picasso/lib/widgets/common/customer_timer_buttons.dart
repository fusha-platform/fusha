import 'package:material_ui/material_ui.dart';
import 'package:picasso/models/config.dart';

import '../../di/injection_container.dart';

class CustomeTimerButtons extends StatelessWidget {
  final Color? bgColor;
  final Color? borderColor;
  final Widget? child;
  final void Function()? onTap;
  final double? width;
  final double? height;
  const CustomeTimerButtons({
    super.key,
    this.bgColor,
    this.borderColor,
    this.child,
    this.onTap,
    this.height,
    this.width,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Container(
        width: width ?? 55,
        height: height ?? 55,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: BorderRadius.circular(100),
          border: Border.all(
            color: borderColor ?? sl<Config>().theme!.black,
            width: 2,
          ),
        ),
        child: child,
      ),
    );
  }
}

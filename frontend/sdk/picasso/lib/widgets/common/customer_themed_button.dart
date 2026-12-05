import 'package:material_ui/material_ui.dart';
import 'package:picasso/utils/gradients.dart';

import 'general_button.dart';

class CustomerThemedButton extends StatelessWidget {
  final VoidCallback? onPressed;
  final Widget child;
  final Alignment gradientBegin;
  final Alignment gradientEnd;
  final double height;
  final double? width;
  final BorderRadius? radius;
  final double elevation;
  final bool isHotkey;

  const CustomerThemedButton({
    super.key,
    this.onPressed,
    required this.child,
    this.gradientBegin = Alignment.bottomLeft,
    this.gradientEnd = Alignment.topRight,
    this.height = 48,
    this.width,
    this.radius,
    this.elevation = 8,
    this.isHotkey = false,
  });

  @override
  Widget build(BuildContext context) {
    bool isLTR = Directionality.of(context) == TextDirection.ltr;

    final (Alignment begin, Alignment end) = Gradients.gradientEdges(
      isLTR: isLTR,
      gradientBegin: gradientBegin,
      gradientEnd: gradientEnd,
    );

    return GeneralButton(
      onPressed: onPressed,
      height: height,
      width: width,
      radius: radius,
      elevation: elevation,
      gradientBegin: begin,
      gradientEnd: end,
      gradientColors: Gradients.customer,
      isHotKey: isHotkey,
      child: child,
    );
  }
}

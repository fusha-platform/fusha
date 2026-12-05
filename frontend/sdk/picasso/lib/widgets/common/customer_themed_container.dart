import 'package:material_ui/material_ui.dart';
import 'package:picasso/utils/gradients.dart';

class CustomerThemedContainer extends StatelessWidget {
  final Widget child;
  final Alignment gradientBegin;
  final Alignment gradientEnd;
  final double height;
  final double? width;
  final BorderRadius? radius;

  const CustomerThemedContainer({
    super.key,
    required this.child,
    this.gradientBegin = Alignment.bottomLeft,
    this.gradientEnd = Alignment.topRight,
    this.height = 48,
    this.width,
    this.radius,
  });

  @override
  Widget build(BuildContext context) {
    bool isLTR = Directionality.of(context) == TextDirection.ltr;

    final (Alignment begin, Alignment end) = Gradients.gradientEdges(
      isLTR: isLTR,
      gradientBegin: gradientBegin,
      gradientEnd: gradientEnd,
    );

    return Container(
      height: height,
      width: width,
      decoration: BoxDecoration(
        borderRadius: radius,
        gradient: LinearGradient(
          begin: begin,
          end: end,
          colors: Gradients.customer,
        ),
      ),
      child: child,
    );
  }
}

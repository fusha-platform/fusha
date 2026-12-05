import 'package:flutter/widgets.dart';
import 'dart:math' as math;

class CustomCircularProgressIndicator extends StatelessWidget {
  final double value; // Value between 0 and 1
  final Color progressColor;
  final Color remainingColor;
  final double progressThickness;
  final double remainingThickness;
  final Widget? child;
  final double size;

  const CustomCircularProgressIndicator({
    super.key,
    required this.value,
    required this.progressColor,
    required this.remainingColor,
    this.child,
    this.size = 100.0, // Default size
    this.progressThickness = 8.0, // Default thickness of progress circle
    this.remainingThickness = 8.0, // Default thickness of remaining circle
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(
        painter: _CustomCircularProgressPainter(
          value: value,
          progressColor: progressColor,
          remainingColor: remainingColor,
          progressThickness: progressThickness,
          remainingThickness: remainingThickness,
        ),
        child: child,
      ),
    );
  }
}

class _CustomCircularProgressPainter extends CustomPainter {
  final double value;
  final Color progressColor;
  final Color remainingColor;
  final double progressThickness;
  final double remainingThickness;

  _CustomCircularProgressPainter({
    required this.value,
    required this.progressColor,
    required this.remainingColor,
    required this.progressThickness,
    required this.remainingThickness,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final Paint progressPaint = Paint()
      ..color = progressColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = progressThickness
      ..strokeCap = StrokeCap.round; // Rounded edges

    final Paint remainingPaint = Paint()
      ..color = remainingColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = remainingThickness
      ..strokeCap = StrokeCap.round; // Rounded edges

    final double radius = math.min(size.width, size.height) / 2;
    final Offset center = Offset(size.width / 2, size.height / 2);

    canvas.drawCircle(center, radius, remainingPaint);

    final double arcAngle = 2 * math.pi * value;

    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius),
      -math.pi / 2,
      arcAngle,
      false,
      progressPaint,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) {
    return true;
  }
}

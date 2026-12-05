import 'package:material_ui/material_ui.dart';

class DashedDivider extends StatelessWidget {
  final double height;
  final Color color;
  final double dashWidth;
  final double dashSpace;

  const DashedDivider({
    super.key,
    this.height = 1,
    this.color = Colors.black,
    this.dashWidth = 5,
    this.dashSpace = 3,
  });

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: Size(double.infinity, height),
      painter: DashedDividerPainter(color, dashWidth, dashSpace),
    );
  }
}

class DashedDividerPainter extends CustomPainter {
  final Paint _paint;
  final double dashWidth;
  final double dashSpace;

  DashedDividerPainter(Color color, this.dashWidth, this.dashSpace)
      : _paint = Paint()
          ..color = color
          ..strokeWidth = 1
          ..style = PaintingStyle.stroke;

  @override
  void paint(Canvas canvas, Size size) {
    final double y = size.height / 2;
    double startX = 0;

    while (startX < size.width) {
      canvas.drawLine(
        Offset(startX, y),
        Offset(startX + dashWidth, y),
        _paint,
      );
      startX += dashWidth + dashSpace;
    }
  }

  @override
  bool shouldRepaint(DashedDividerPainter oldDelegate) {
    return oldDelegate._paint.color != _paint.color || oldDelegate.dashWidth != dashWidth || oldDelegate.dashSpace != dashSpace;
  }
}

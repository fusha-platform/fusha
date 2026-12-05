import 'package:material_ui/material_ui.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';

class DropOffPainterMarker extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    Paint paint0Fill = Paint()..style = PaintingStyle.fill;
    paint0Fill.color = const Color(0xffDADADA).withValues(alpha: 1.0);
    canvas.drawOval(
        Rect.fromCenter(
            center: Offset(size.width * 0.5000000, size.height * 0.9453125),
            width: size.width * 0.3333333,
            height: size.height * 0.05729167),
        paint0Fill);

    Path path_1 = Path();
    path_1.moveTo(130, 214.992);
    path_1.cubicTo(180.297, 207.941, 219, 164.74, 219, 112.5);
    path_1.cubicTo(219, 55.3385, 172.661, 9, 115.5, 9);
    path_1.cubicTo(58.3385, 9, 12, 55.3385, 12, 112.5);
    path_1.cubicTo(12, 164.74, 50.7033, 207.941, 101, 214.992);
    path_1.lineTo(101, 354.5);
    path_1.cubicTo(101, 362.508, 107.492, 369, 115.5, 369);
    path_1.cubicTo(123.508, 369, 130, 362.508, 130, 354.5);
    path_1.lineTo(130, 214.992);
    path_1.close();

    Paint paint1Fill = Paint()..style = PaintingStyle.fill;
    paint1Fill.color = sl<Config>().theme!.customerColor;
    canvas.drawPath(path_1, paint1Fill);

    // Inside circle white
    Paint path8Fill = Paint()..style = PaintingStyle.fill;
    path8Fill.color = sl<Config>().theme!.superWhite;
    canvas.drawCircle(Offset(size.width * 11.5, size.height * 1.2), size.width * 7.5, path8Fill);

    // small circle next to box
    Path path_2 = Path();
    path_2.moveTo(151.708, 131.954);
    path_2.cubicTo(151.774, 134.422, 151.116, 136.759, 149.931, 138.767);
    path_2.cubicTo(149.272, 139.952, 148.384, 141.039, 147.396, 141.927);
    path_2.cubicTo(145.125, 144.034, 142.129, 145.318, 138.805, 145.417);
    path_2.cubicTo(133.999, 145.515, 129.753, 143.047, 127.416, 139.261);
    path_2.cubicTo(126.165, 137.319, 125.408, 134.982, 125.375, 132.513);
    path_2.cubicTo(125.276, 128.366, 127.119, 124.613, 130.082, 122.145);
    path_2.cubicTo(132.32, 120.301, 135.151, 119.149, 138.245, 119.083);
    path_2.cubicTo(145.52, 118.919, 151.544, 124.679, 151.708, 131.954);
    path_2.close();

    Paint paint2Stroke = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = size.width * 2;
    paint2Stroke.color = sl<Config>().theme!.superWhite;
    paint2Stroke.strokeCap = StrokeCap.round;
    paint2Stroke.strokeJoin = StrokeJoin.round;
    canvas.drawPath(path_2, paint2Stroke);

    Paint paint2Fill = Paint()..style = PaintingStyle.fill;
    paint2Fill.color = sl<Config>().theme!.superBlack;
    canvas.drawPath(path_2, paint2Fill);

    // Box
    Path path_5 = Path();
    path_5.moveTo(147.131, 103.185);
    path_5.lineTo(147.131, 121.816);
    path_5.lineTo(122.312, 143.837);
    path_5.cubicTo(118.56, 145.944, 112.437, 145.944, 108.685, 143.837);
    path_5.lineTo(91.1073, 134.094);
    path_5.cubicTo(87.1244, 131.888, 83.8657, 126.358, 83.8657, 121.816);
    path_5.lineTo(83.8657, 103.185);
    path_5.cubicTo(83.8657, 98.6423, 87.1244, 93.1123, 91.1073, 90.9069);
    path_5.lineTo(108.685, 81.1635);
    path_5.cubicTo(112.437, 79.0568, 118.56, 79.0568, 122.312, 81.1635);
    path_5.lineTo(139.89, 90.9069);
    path_5.cubicTo(143.873, 93.1123, 147.131, 98.6423, 147.131, 103.185);
    path_5.close();

    Paint paint5Fill = Paint()..style = PaintingStyle.fill;
    paint5Fill.color = sl<Config>().theme!.superBlack;
    canvas.drawPath(path_5, paint5Fill);

    // upper lines in top of box
    Path path_6 = Path();
    path_6.moveTo(86.4341, 97.4917);
    path_6.lineTo(115.499, 114.312);
    path_6.lineTo(144.367, 97.5903);

    Paint paint6Stroke = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = size.width * 1.2;
    paint6Stroke.color = sl<Config>().theme!.superWhite; // color of line
    paint6Stroke.strokeCap = StrokeCap.round;
    paint6Stroke.strokeJoin = StrokeJoin.round;
    canvas.drawPath(path_6, paint6Stroke);

    Paint paint6Fill = Paint()..style = PaintingStyle.fill; // color of connecting shape since we draw points
    paint6Fill.color = sl<Config>().theme!.superBlack;
    canvas.drawPath(path_6, paint6Fill);

    // Vertical line in the side of box
    Path path_7 = Path();
    path_7.moveTo(115.5, 144.133);
    path_7.lineTo(115.5, 114.278);

    Paint paint7Stroke = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = size.width * 1.2;
    paint7Stroke.color = sl<Config>().theme!.superWhite;
    paint7Stroke.strokeCap = StrokeCap.round;
    paint7Stroke.strokeJoin = StrokeJoin.round;
    canvas.drawPath(path_7, paint7Stroke);

    Paint paint7Fill = Paint()..style = PaintingStyle.fill;
    paint7Fill.color = sl<Config>().theme!.superBlack;
    canvas.drawPath(path_7, paint7Fill);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) {
    return true;
  }
}

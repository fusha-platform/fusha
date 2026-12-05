import 'package:material_ui/material_ui.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';

class PickUpPinterMarker extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    Paint paint0Fill = Paint()..style = PaintingStyle.fill;
    paint0Fill.color = sl<Config>().theme!.white0;
    canvas.drawOval(
        Rect.fromCenter(
            center: Offset(size.width * 0.5, size.height * 0.9242424),
            width: size.width * 0.3221757,
            height: size.height * 0.08333333),
        paint0Fill);

    // shape border
    Path path_1 = Path();
    path_1.moveTo(146.879, 219.448);
    path_1.cubicTo(192.43, 207.365, 226, 165.853, 226, 116.5);
    path_1.cubicTo(226, 57.6817, 178.318, 10, 119.5, 10);
    path_1.cubicTo(60.6817, 10, 13, 57.6817, 13, 116.5);
    path_1.cubicTo(13, 165.853, 46.5697, 207.365, 92.1206, 219.448);
    path_1.lineTo(118.033, 247.416);
    path_1.cubicTo(118.824, 248.271, 120.176, 248.271, 120.967, 247.416);
    path_1.lineTo(146.879, 219.448);
    path_1.close();

    Paint paint1Fill = Paint()..style = PaintingStyle.fill;
    paint1Fill.color = sl<Config>().theme!.customerColor;
    canvas.drawPath(path_1, paint1Fill);

    // Inside circle white
    Paint path2Fill = Paint()..style = PaintingStyle.fill;
    path2Fill.color = sl<Config>().theme!.superWhite;
    canvas.drawCircle(Offset(size.width * 1.18, size.height * 1.15), size.width * 0.75, path2Fill);

    // P letter
    Path path_4 = Path();
    path_4.moveTo(97.8097, 146);
    path_4.lineTo(97.8097, 87.8182);
    path_4.lineTo(121.844, 87.8182);
    path_4.cubicTo(126.2, 87.8182, 129.959, 88.6705, 133.122, 90.375);
    path_4.cubicTo(136.304, 92.0606, 138.757, 94.4186, 140.48, 97.4489);
    path_4.cubicTo(142.204, 100.46, 143.065, 103.964, 143.065, 107.96);
    path_4.cubicTo(143.065, 111.975, 142.185, 115.489, 140.423, 118.5);
    path_4.cubicTo(138.681, 121.492, 136.19, 123.812, 132.952, 125.46);
    path_4.cubicTo(129.713, 127.108, 125.868, 127.932, 121.418, 127.932);
    path_4.lineTo(106.588, 127.932);
    path_4.lineTo(106.588, 116.852);
    path_4.lineTo(118.804, 116.852);
    path_4.cubicTo(120.925, 116.852, 122.696, 116.483, 124.116, 115.744);
    path_4.cubicTo(125.556, 115.006, 126.645, 113.973, 127.384, 112.648);
    path_4.cubicTo(128.122, 111.303, 128.491, 109.741, 128.491, 107.96);
    path_4.cubicTo(128.491, 106.161, 128.122, 104.608, 127.384, 103.301);
    path_4.cubicTo(126.645, 101.975, 125.556, 100.953, 124.116, 100.233);
    path_4.cubicTo(122.677, 99.5133, 120.906, 99.1534, 118.804, 99.1534);
    path_4.lineTo(111.872, 99.1534);
    path_4.lineTo(111.872, 146);
    path_4.lineTo(97.8097, 146);
    path_4.close();

    Paint paint4Fill = Paint()..style = PaintingStyle.fill;
    paint4Fill.color = sl<Config>().theme!.superBlack;
    canvas.drawPath(path_4, paint4Fill);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) {
    return true;
  }
}

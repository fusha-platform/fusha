import 'package:material_ui/material_ui.dart';
import 'package:picasso/models/config.dart';

import '../../di/injection_container.dart';

class DriverTruckPainterMarker extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
// window
    Path path_0 = Path();
    path_0.moveTo(58.74, 21.714);
    path_0.lineTo(40.2864, 21.714);
    path_0.lineTo(40.2864, 7.94506);
    path_0.lineTo(54.491, 7.94506);
    path_0.lineTo(58.74, 21.714);
    path_0.close();

    Paint paint0Fill = Paint()..style = PaintingStyle.fill;
    paint0Fill.color = sl<Config>().theme!.customerColor.withValues(alpha: 0.34);
    canvas.drawPath(path_0, paint0Fill);

// window
    Path path_1 = Path();
    path_1.moveTo(61.4, 32.2246);
    path_1.cubicTo(61.4, 33.0016, 60.77, 33.6258, 59.9928, 33.6258);
    path_1.lineTo(56.9812, 33.6258);
    path_1.cubicTo(56.9876, 33.3554, 56.9916, 33.0844, 56.9916, 32.8142);
    path_1.cubicTo(56.9916, 31.2186, 56.5866, 29.8452, 55.9432, 28.7266);
    path_1.lineTo(59.9928, 28.7266);
    path_1.cubicTo(60.77, 28.7266, 61.4, 29.3508, 61.4, 30.1278);
    path_1.close();

    Paint paint1Fill = Paint()..style = PaintingStyle.fill;
    paint1Fill.color = sl<Config>().theme!.grey14;
    canvas.drawPath(path_1, paint1Fill);

// truck from front

    Path path_2 = Path();
    path_2.moveTo(53.5198, 9.4745);
    path_2.lineTo(38.3698, 9.4745);
    path_2.cubicTo(38.2594, 9.4745, 38.1698, 9.56413, 38.1698, 9.67454);
    path_2.lineTo(38.1698, 33.4318);
    path_2.cubicTo(38.1698, 33.5423, 38.2594, 33.6319, 38.3698, 33.6319);
    path_2.lineTo(43.2604, 33.6319);
    path_2.cubicTo(43.3752, 33.6319, 43.476, 33.5168, 43.4746, 33.4018);
    path_2.cubicTo(43.4741, 33.3488, 43.4746, 33.2957, 43.4746, 33.2427);
    path_2.cubicTo(43.4746, 29.5378, 46.495, 26.5038, 51.2838, 26.5038);
    path_2.cubicTo(53.6322, 26.5038, 55.1628, 27.7586, 56.3066, 29.895);
    path_2.cubicTo(56.411, 30.2822, 56.4936, 30.679, 56.5642, 31.0834);
    path_2.cubicTo(56.5964, 31.2404, 56.7418, 31.3932, 56.9316, 31.3932);
    path_2.lineTo(59.7928, 31.3932);
    path_2.cubicTo(59.9704, 31.3932, 60.1188, 31.2506, 60.1188, 31.073);
    path_2.lineTo(60.1188, 18.8436);
    path_2.cubicTo(60.1188, 17.5396, 59.924, 16.2734, 59.5802, 15.052);
    path_2.lineTo(55.868, 8.12168);
    path_2.cubicTo(55.3146, 6.16536, 53.9036, 4.73752, 52.7198, 4.73752);
    path_2.close();
    path_2.moveTo(41.2442, 18.8634);
    path_2.cubicTo(41.1346, 18.8634, 41.0346, 18.9634, 41.0346, 19.073);
    path_2.lineTo(41.0346, 23.6782);
    path_2.cubicTo(41.0346, 23.7887, 41.1346, 23.8887, 41.2442, 23.8887);
    path_2.lineTo(53.6462, 23.8887);
    path_2.cubicTo(53.7298, 23.8887, 53.8006, 23.8199, 53.845, 23.7314);
    path_2.lineTo(56.402, 18.3027);
    path_2.cubicTo(56.515, 17.9903, 56.2566, 17.6849, 55.9436, 17.5719);
    path_2.lineTo(41.2442, 17.5719);
    path_2.cubicTo(41.1346, 17.5719, 41.0346, 17.6719, 41.0346, 17.7815);
    path_2.lineTo(41.0346, 18.8634);
    path_2.close();

    Paint paint2Fill = Paint()..style = PaintingStyle.fill;
    paint2Fill.color = sl<Config>().theme!.grey15;
    canvas.drawPath(path_2, paint2Fill);

// front tire

    Path path_3 = Path();
    path_3.moveTo(44.6494, 33.6318);
    path_3.cubicTo(44.6416, 33.5114, 44.636, 33.391, 44.636, 33.2706);
    path_3.cubicTo(44.636, 30.1822, 47.1396, 27.6802, 50.2258, 27.6802);
    path_3.cubicTo(52.4336, 27.6802, 54.342, 28.96, 55.2492, 30.8174);
    path_3.cubicTo(55.6112, 31.5572, 55.8152, 32.3904, 55.8152, 33.2706);
    path_3.cubicTo(55.8152, 33.391, 55.8096, 33.5114, 55.8018, 33.6318);
    path_3.cubicTo(55.6264, 36.5494, 53.1916, 38.8578, 50.2258, 38.8578);
    path_3.cubicTo(47.361, 38.8578, 44.9262, 36.5494, 44.6494, 33.6318);
    path_3.close();
    path_3.moveTo(52.5184, 33.2706);
    path_3.cubicTo(52.5184, 32.0044, 50.4898, 30.8564, 50.2258, 30.8564);
    path_3.cubicTo(49.9618, 30.8564, 47.9332, 32.0044, 47.9332, 33.2706);
    path_3.cubicTo(47.9332, 34.5368, 49.9618, 35.6848, 50.2258, 35.6848);
    path_3.cubicTo(50.4898, 35.6848, 52.5184, 34.5368, 52.5184, 33.2706);
    path_3.close();

    Paint paint3Fill = Paint()..style = PaintingStyle.fill;
    paint3Fill.color = sl<Config>().theme!.superBlack;
    canvas.drawPath(path_3, paint3Fill);

// front tire
    Path path_4 = Path();
    path_4.moveTo(50.2258, 30.8564);
    path_4.cubicTo(52.5184, 30.8564, 52.5184, 32.0044, 52.5184, 33.2706);
    path_4.cubicTo(52.5184, 34.5368, 52.5184, 35.6848, 50.2258, 35.6848);
    path_4.cubicTo(47.9332, 35.6848, 47.9332, 34.5368, 47.9332, 33.2706);
    path_4.cubicTo(47.9332, 32.0044, 47.9332, 30.8564, 50.2258, 30.8564);
    path_4.close();

    Paint paint4Fill = Paint()..style = PaintingStyle.fill;
    paint4Fill.color = sl<Config>().theme!.superWhite;
    canvas.drawPath(path_4, paint4Fill);

// truck from behined

    Path path_5 = Path();
    path_5.moveTo(36.9684, 0.142236);
    path_5.cubicTo(37.6312, 0.142236, 38.1684, 0.679443, 38.1684, 1.34227);
    path_5.lineTo(38.1684, 32.4318);
    path_5.cubicTo(38.1684, 33.0946, 37.6312, 33.6318, 36.9684, 33.6318);
    path_5.lineTo(18.4057, 33.6318);
    path_5.cubicTo(18.2082, 33.6318, 18.0526, 33.4775, 18.0526, 33.2706);
    path_5.cubicTo(18.0526, 29.5376, 15.0187, 26.5037, 11.288, 26.5037);
    path_5.cubicTo(8.67892, 26.5037, 6.34956, 27.96, 5.2084, 30.2998);
    path_5.cubicTo(5.05782, 30.6055, 4.75632, 30.8564, 4.41538, 30.8564);
    path_5.lineTo(2.60718, 30.8564);
    path_5.cubicTo(2.31844, 30.8564, 2.08512, 30.6231, 2.08512, 30.3344);
    path_5.lineTo(2.08512, 1.34227);
    path_5.cubicTo(2.08512, 0.679443, 2.62233, 0.142236, 3.28516, 0.142236);
    path_5.lineTo(36.9684, 0.142236);
    path_5.close();

    Paint paint5Fill = Paint()..style = PaintingStyle.fill;
    paint5Fill.color = sl<Config>().theme!.customerColor;
    canvas.drawPath(path_5, paint5Fill);

// back tire
    Path path_6 = Path();
    path_6.moveTo(16.8761, 33.2684);
    path_6.cubicTo(16.8761, 33.59, 16.8722, 33.9116, 16.8684, 34.2332);
    path_6.cubicTo(16.6774, 36.5494, 14.2526, 38.8578, 11.288, 38.8578);
    path_6.cubicTo(8.32238, 38.8578, 5.89758, 36.5494, 5.70664, 34.2332);
    path_6.cubicTo(5.70372, 33.9116, 5.69982, 33.59, 5.69982, 33.2684);
    path_6.cubicTo(5.69982, 32.39, 6.1812, 31.5586, 7.36458, 30.8174);
    path_6.cubicTo(9.16146, 29.36, 12.2802, 27.6802, 16.8761, 27.6802);
    path_6.close();
    path_6.moveTo(13.5808, 33.2684);
    path_6.cubicTo(13.5808, 32.0044, 12.552, 30.8564, 11.288, 30.8564);
    path_6.cubicTo(10.024, 30.8564, 8.99524, 32.0044, 8.99524, 33.2684);
    path_6.cubicTo(8.99524, 34.5324, 10.024, 35.6804, 11.288, 35.6804);
    path_6.cubicTo(12.552, 35.6804, 13.5808, 34.5324, 13.5808, 33.2684);
    path_6.close();

    Paint paint6Fill = Paint()..style = PaintingStyle.fill;
    paint6Fill.color = sl<Config>().theme!.superBlack;
    canvas.drawPath(path_6, paint6Fill);

// back tire
    Path path_7 = Path();
    path_7.moveTo(11.2879, 30.8564);
    path_7.cubicTo(12.552, 30.8564, 13.5808, 32.0044, 13.5808, 33.2684);
    path_7.cubicTo(13.5808, 34.5324, 12.552, 35.6804, 11.2879, 35.6804);
    path_7.cubicTo(10.024, 35.6804, 8.99524, 34.5324, 8.99524, 33.2684);
    path_7.cubicTo(8.99524, 32.0044, 10.024, 30.8564, 11.2879, 30.8564);
    path_7.close();

    Paint paint7Fill = Paint()..style = PaintingStyle.fill;
    paint7Fill.color = sl<Config>().theme!.superWhite;
    canvas.drawPath(path_7, paint7Fill);

    Path path_8 = Path();
    path_8.moveTo(4.52212, 33.2684);
    path_8.cubicTo(4.52212, 33.59, 4.52604, 33.914, 4.53356, 34.2332);
    path_8.lineTo(1.40716, 34.2332);
    path_8.cubicTo(0.630052, 34.2332, 0, 33.5996, 0, 32.8156);
    path_8.cubicTo(0, 32.0324, 0.630052, 31.4002, 1.40716, 31.4002);
    path_8.lineTo(4.83988, 31.4002);
    path_8.cubicTo(4.67638, 32.3652, 4.52212, 33.2874, 4.52212, 33.2684);
    path_8.close();

    Paint paint8Fill = Paint()..style = PaintingStyle.fill;
    paint8Fill.color = sl<Config>().theme!.grey14;
    canvas.drawPath(path_8, paint8Fill);

// car light

    Path path_9 = Path();
    path_9.moveTo(58.0968, 27.354);
    path_9.lineTo(57.1622, 27.354);
    path_9.cubicTo(56.5954, 27.354, 56.136, 26.8946, 56.136, 26.3278);
    path_9.lineTo(56.136, 23.9424);
    path_9.cubicTo(56.136, 23.3756, 56.5954, 22.9162, 57.1622, 22.9162);
    path_9.lineTo(58.0968, 22.9162);
    path_9.lineTo(58.0968, 27.354);
    path_9.close();

    Paint paint9Fill = Paint()..style = PaintingStyle.fill;
    paint9Fill.color = sl<Config>().theme!.yellow1;
    canvas.drawPath(path_9, paint9Fill);

// wihte lines in truck

    Path path_10 = Path();
    path_10.moveTo(35.2564, 2.99722);
    path_10.lineTo(4.32032, 2.99722);
    path_10.lineTo(4.32032, 4.95796);
    path_10.lineTo(35.2564, 4.95796);
    path_10.lineTo(35.2564, 2.99722);
    path_10.close();

    Paint paint10Fill = Paint()..style = PaintingStyle.fill;
    paint10Fill.color = sl<Config>().theme!.superWhite;
    canvas.drawPath(path_10, paint10Fill);

    Path path_11 = Path();
    path_11.moveTo(35.2564, 6.96564);
    path_11.lineTo(4.32032, 6.96564);
    path_11.lineTo(4.32032, 8.92638);
    path_11.lineTo(35.2564, 8.92638);
    path_11.lineTo(35.2564, 6.96564);
    path_11.close();

    Paint paint11Fill = Paint()..style = PaintingStyle.fill;
    paint11Fill.color = sl<Config>().theme!.superWhite;
    canvas.drawPath(path_11, paint11Fill);

    Path path_12 = Path();
    path_12.moveTo(35.2564, 21.9946);
    path_12.lineTo(4.32032, 21.9946);
    path_12.lineTo(4.32032, 23.9553);
    path_12.lineTo(35.2564, 23.9553);
    path_12.lineTo(35.2564, 21.9946);
    path_12.close();

    Paint paint12Fill = Paint()..style = PaintingStyle.fill;
    paint12Fill.color = sl<Config>().theme!.superWhite;
    canvas.drawPath(path_12, paint12Fill);

    Path path_13 = Path();
    path_13.moveTo(35.2564, 15.6622);
    path_13.lineTo(4.32032, 15.6622);
    path_13.lineTo(4.32032, 17.6229);
    path_13.lineTo(35.2564, 17.6229);
    path_13.lineTo(35.2564, 15.6622);
    path_13.close();

    Paint paint13Fill = Paint()..style = PaintingStyle.fill;
    paint13Fill.color = sl<Config>().theme!.superWhite;
    canvas.drawPath(path_13, paint13Fill);

    Path path_14 = Path();
    path_14.moveTo(42.2036, 9.41524);
    path_14.lineTo(51.7642, 18.8634);
    path_14.lineTo(57.1158, 18.8634);
    path_14.lineTo(53.2884, 9.41524);
    path_14.lineTo(42.2036, 9.41524);
    path_14.close();

    Paint paint14Fill = Paint()..style = PaintingStyle.fill;
    paint14Fill.color = sl<Config>().theme!.white0;
    canvas.drawPath(path_14, paint14Fill);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) {
    return true;
  }
}

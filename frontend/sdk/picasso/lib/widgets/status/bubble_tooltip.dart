import 'package:material_ui/material_ui.dart';

class BubbleTooltipShape extends ShapeBorder {
  final double arrowWidth;
  final double arrowHeight;
  final double radius;

  const BubbleTooltipShape({
    this.arrowWidth = 14.0,
    this.arrowHeight = 8.0,
    this.radius = 10.0,
  });

  @override
  EdgeInsetsGeometry get dimensions => EdgeInsets.only(bottom: arrowHeight);

  @override
  Path getOuterPath(Rect rect, {TextDirection? textDirection}) {
    final r = radius;
    final aw = arrowWidth;
    final ah = arrowHeight;
    final body = Rect.fromLTRB(rect.left, rect.top, rect.right, rect.bottom - ah);
    final cx = rect.left + rect.width / 2;

    return Path()
      ..addRRect(RRect.fromRectAndRadius(body, Radius.circular(r)))
      ..moveTo(cx - aw / 2, body.bottom)
      ..lineTo(cx, body.bottom + ah)
      ..lineTo(cx + aw / 2, body.bottom)
      ..close();
  }

  @override
  Path getInnerPath(Rect rect, {TextDirection? textDirection}) => getOuterPath(rect);

  @override
  void paint(Canvas canvas, Rect rect, {TextDirection? textDirection}) {}

  @override
  ShapeBorder scale(double t) => this;
}

import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import 'fusha_backdrop.dart';

enum SceneKind { discover, book, share }

class SceneArt extends StatelessWidget {
  const SceneArt({
    super.key,
    required this.kind,
    required this.reveal,
    required this.ambient,
    required this.ink,
  });

  final SceneKind kind;
  final double reveal;
  final double ambient;
  final Color ink;

  @override
  Widget build(BuildContext context) {
    return ExcludeSemantics(
      child: RepaintBoundary(
        child: CustomPaint(
          size: .infinite,
          painter: _ScenePainter(kind, reveal, ambient, ink),
        ),
      ),
    );
  }
}

class _ScenePainter extends CustomPainter {
  _ScenePainter(this.kind, this.reveal, this.ambient, this.ink);

  final SceneKind kind;
  final double reveal;
  final double ambient;
  final Color ink;

  static const _white = Colors.white;
  static const _tau = 2 * math.pi;

  @override
  void paint(Canvas canvas, Size size) {
    final r = math.min(size.width, size.height) / 2;
    if (r <= 0 || reveal <= 0) return;
    canvas.translate(size.width / 2, size.height / 2);
    switch (kind) {
      case .discover:
        _discover(canvas, r);
      case .book:
        _book(canvas, r);
      case .share:
        _share(canvas, r);
    }
  }

  void _spark(Canvas canvas, Offset at, double s, double alpha) {
    if (s <= 0) return;
    final path = Path()
      ..moveTo(at.dx, at.dy - s)
      ..quadraticBezierTo(at.dx, at.dy, at.dx + s, at.dy)
      ..quadraticBezierTo(at.dx, at.dy, at.dx, at.dy + s)
      ..quadraticBezierTo(at.dx, at.dy, at.dx - s, at.dy)
      ..quadraticBezierTo(at.dx, at.dy, at.dx, at.dy - s)
      ..close();
    canvas.drawPath(path, Paint()..color = _white.withValues(alpha: alpha));
  }

  void _glow(Canvas canvas, double radius, double alpha) {
    canvas.drawCircle(
      .zero,
      radius,
      Paint()
        ..shader = RadialGradient(
          colors: [
            _white.withValues(alpha: alpha),
            _white.withValues(alpha: 0),
          ],
        ).createShader(Rect.fromCircle(center: .zero, radius: radius)),
    );
  }

  Path _blob(double radius, double seed) {
    final path = Path();
    for (var k = 0; k <= 72; k++) {
      final a = k / 72 * _tau;
      final rr =
          radius *
          (1 +
              0.06 * math.sin(3 * a + seed + ambient * _tau) +
              0.04 * math.sin(5 * a - seed));
      final o = Offset(math.cos(a) * rr, math.sin(a) * rr);
      k == 0 ? path.moveTo(o.dx, o.dy) : path.lineTo(o.dx, o.dy);
    }
    return path..close();
  }

  void _discover(Canvas canvas, double r) {
    _glow(canvas, r, 0.3 * segment(reveal, 0, 0.4));

    final stroke = Paint()
      ..style = .stroke
      ..strokeWidth = 1.5;
    for (var i = 0; i < 2; i++) {
      final e = segment(reveal, 0.05 + 0.1 * i, 0.5 + 0.1 * i);
      canvas.drawPath(
        _blob(r * (0.5 + 0.28 * i) * e, 1.3 + i * 2),
        stroke..color = _white.withValues(alpha: 0.14 * e),
      );
    }

    const rings = [0.34, 0.62, 0.92];
    for (var i = 0; i < rings.length; i++) {
      final e = segment(reveal, 0.05 + 0.1 * i, 0.55 + 0.1 * i);
      final rect = Rect.fromCircle(center: .zero, radius: r * rings[i] * e);
      stroke.color = _white.withValues(alpha: (0.45 - 0.12 * i) * e);
      if (i < 2) {
        canvas.drawOval(rect, stroke);
        continue;
      }
      const dashes = 40;
      for (var k = 0; k < dashes; k++) {
        canvas.drawArc(
          rect,
          k * _tau / dashes + ambient * _tau * 0.25,
          _tau / dashes * 0.5,
          false,
          stroke,
        );
      }
    }

    final disc = segment(reveal, 0.1, 0.5, Curves.easeOutBack);
    canvas.drawCircle(
      .zero,
      r * 0.26 * disc,
      Paint()..color = _white.withValues(alpha: 0.14),
    );
    canvas.drawCircle(
      .zero,
      r * 0.26 * disc,
      Paint()
        ..style = .stroke
        ..strokeWidth = 1.5
        ..color = _white.withValues(alpha: 0.6),
    );

    final spin = segment(reveal, 0.3, 0.95, Curves.easeOutBack);
    final needle =
        (1 - spin) * -math.pi * 1.5 + 0.55 + 0.1 * math.sin(ambient * _tau);
    final len = r * 0.2;
    canvas.save();
    canvas.rotate(needle);
    canvas.drawPath(
      Path()
        ..moveTo(0, -len)
        ..lineTo(len * 0.34, 0)
        ..lineTo(-len * 0.34, 0)
        ..close(),
      Paint()..color = _white,
    );
    canvas.drawPath(
      Path()
        ..moveTo(0, len)
        ..lineTo(len * 0.34, 0)
        ..lineTo(-len * 0.34, 0)
        ..close(),
      Paint()..color = _white.withValues(alpha: 0.45),
    );
    canvas.drawCircle(.zero, len * 0.12, Paint()..color = ink);
    canvas.restore();

    const pins = [(0.62, -0.9), (0.92, 0.35), (0.62, 2.5), (0.92, -2.3)];
    for (var k = 0; k < pins.length; k++) {
      final (ring, angle) = pins[k];
      final e = segment(
        reveal,
        0.4 + 0.1 * k,
        0.8 + 0.1 * k,
        Curves.easeOutBack,
      );
      if (e <= 0) continue;
      final a = angle + 0.06 * math.sin(ambient * _tau + k);
      final at = Offset(math.cos(a), math.sin(a)) * (r * ring);
      final pulse = (ambient * 2 + k * 0.25) % 1;
      canvas.drawCircle(
        at,
        r * 0.07 * (1 + pulse * 1.6),
        Paint()
          ..style = .stroke
          ..strokeWidth = 1.5
          ..color = _white.withValues(alpha: (1 - pulse) * 0.4 * e),
      );
      canvas.drawCircle(at, r * 0.065 * e, Paint()..color = _white);
      canvas.drawCircle(at, r * 0.026 * e, Paint()..color = ink);
    }
  }

  void _book(Canvas canvas, double r) {
    final back = segment(reveal, 0, 0.55);
    final front = segment(reveal, 0.15, 0.7);
    final pop = segment(reveal, 0.45, 0.85, Curves.easeOutBack);
    final tick = segment(reveal, 0.7, 1);
    final bob = math.sin(ambient * _tau) * r * 0.015;
    final w = r * 1.3;
    final h = r * 1.62;

    _glow(canvas, r, 0.22 * back);

    canvas.save();
    canvas.translate(r * 0.14, r * 0.06 + r * 0.1 * (1 - back));
    canvas.rotate(0.12 * back);
    final backShape = RRect.fromRectAndRadius(
      Rect.fromCenter(center: .zero, width: w, height: h),
      Radius.circular(r * 0.14),
    );
    canvas.drawRRect(
      backShape,
      Paint()..color = _white.withValues(alpha: 0.16 * back),
    );
    canvas.drawRRect(
      backShape,
      Paint()
        ..style = .stroke
        ..strokeWidth = 1.5
        ..color = _white.withValues(alpha: 0.32 * back),
    );
    canvas.restore();

    canvas.save();
    canvas.translate(-r * 0.04, bob + r * 0.14 * (1 - front));
    canvas.rotate(-0.05 * front);
    final notchY = h / 2 - h * 0.22;
    final card = Path.combine(
      PathOperation.difference,
      Path()..addRRect(
        RRect.fromRectAndRadius(
          Rect.fromCenter(center: .zero, width: w, height: h),
          Radius.circular(r * 0.14),
        ),
      ),
      Path()
        ..addOval(
          Rect.fromCircle(center: Offset(-w / 2, notchY), radius: r * 0.09),
        )
        ..addOval(
          Rect.fromCircle(center: Offset(w / 2, notchY), radius: r * 0.09),
        ),
    );
    canvas.drawPath(
      card.shift(Offset(0, r * 0.07)),
      Paint()
        ..color = ink.withValues(alpha: 0.4 * front)
        ..maskFilter = MaskFilter.blur(BlurStyle.normal, r * 0.07),
    );
    canvas.drawPath(
      card,
      Paint()..color = _white.withValues(alpha: 0.97 * front),
    );

    canvas.save();
    canvas.clipPath(card);
    final top = -h / 2;
    canvas.drawRect(
      Rect.fromLTWH(-w / 2, top, w, h * 0.2),
      Paint()..color = ink.withValues(alpha: 0.92 * front),
    );
    for (var k = 0; k < 2; k++) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(
            -w / 2 + w * 0.08,
            top + h * (0.06 + 0.055 * k),
            w * (0.34 - 0.12 * k),
            h * 0.03,
          ),
          Radius.circular(h * 0.015),
        ),
        Paint()..color = _white.withValues(alpha: (0.85 - 0.35 * k) * front),
      );
    }

    final cell = w * 0.21;
    final gridTop = top + h * 0.3;
    for (var row = 0; row < 3; row++) {
      for (var col = 0; col < 4; col++) {
        final at = Offset((col - 1.5) * cell, gridTop + row * h * 0.105);
        final e = segment(
          reveal,
          0.25 + 0.025 * (row * 4 + col),
          0.6 + 0.025 * (row * 4 + col),
        );
        final picked = row == 1 && col == 2;
        canvas.drawCircle(
          at,
          w * 0.042 * e,
          Paint()..color = ink.withValues(alpha: picked ? 0 : 0.16 * e),
        );
        if (picked) {
          canvas.drawCircle(at, w * 0.09 * pop, Paint()..color = ink);
          if (tick > 0) {
            final check = Path()
              ..moveTo(at.dx - w * 0.04, at.dy)
              ..lineTo(at.dx - w * 0.01, at.dy + w * 0.035)
              ..lineTo(at.dx + w * 0.05, at.dy - w * 0.035);
            for (final m in check.computeMetrics()) {
              canvas.drawPath(
                m.extractPath(0, m.length * tick),
                Paint()
                  ..style = .stroke
                  ..strokeWidth = w * 0.02
                  ..strokeCap = .round
                  ..strokeJoin = .round
                  ..color = _white,
              );
            }
          }
        }
      }
    }

    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(-w / 2 + w * 0.08, top + h * 0.64, w * 0.5, h * 0.028),
        Radius.circular(h * 0.014),
      ),
      Paint()..color = ink.withValues(alpha: 0.28 * front),
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(-w / 2 + w * 0.08, top + h * 0.7, w * 0.32, h * 0.022),
        Radius.circular(h * 0.011),
      ),
      Paint()..color = ink.withValues(alpha: 0.14 * front),
    );

    final dash = Paint()
      ..strokeWidth = 1.5
      ..strokeCap = .round
      ..color = ink.withValues(alpha: 0.28 * front);
    for (var x = -w / 2 + r * 0.16; x < w / 2 - r * 0.16; x += r * 0.1) {
      canvas.drawLine(Offset(x, notchY), Offset(x + r * 0.05, notchY), dash);
    }
    for (var k = 0; k < 6; k++) {
      canvas.drawRect(
        Rect.fromLTWH(
          -w * 0.3 + k * w * 0.1,
          notchY + h * 0.07,
          w * (k.isEven ? 0.035 : 0.06),
          h * 0.07,
        ),
        Paint()..color = ink.withValues(alpha: 0.5 * front),
      );
    }
    canvas.restore();
    canvas.restore();

    final twinkle = 0.6 + 0.4 * math.sin(ambient * _tau * 2);
    _spark(
      canvas,
      Offset(r * 0.78, -r * 0.62),
      r * 0.12 * pop * twinkle,
      0.9 * pop,
    );
    _spark(
      canvas,
      Offset(-r * 0.82, r * 0.5),
      r * 0.08 * pop * (1.6 - twinkle),
      0.7 * pop,
    );
  }

  void _person(Canvas canvas, Offset o, double rad, Color color) {
    canvas.save();
    canvas.clipPath(Path()..addOval(Rect.fromCircle(center: o, radius: rad)));
    final paint = Paint()..color = color;
    canvas.drawCircle(o.translate(0, -rad * 0.2), rad * 0.3, paint);
    canvas.drawOval(
      Rect.fromCenter(
        center: o.translate(0, rad * 0.78),
        width: rad * 1.5,
        height: rad * 1.1,
      ),
      paint,
    );
    canvas.restore();
  }

  void _share(Canvas canvas, double r) {
    _glow(canvas, r, 0.26 * segment(reveal, 0, 0.4));
    canvas.drawCircle(
      .zero,
      r * 0.92 * segment(reveal, 0, 0.5),
      Paint()
        ..style = .stroke
        ..strokeWidth = 1.5
        ..color = _white.withValues(alpha: 0.16),
    );

    final centers = [
      for (var k = 0; k < 3; k++)
        Offset(
              math.cos(-math.pi / 2 + k * _tau / 3),
              math.sin(-math.pi / 2 + k * _tau / 3),
            ) *
            (r * 0.45),
    ];

    final link = segment(reveal, 0.5, 0.95, Curves.easeInOut);
    for (var k = 0; k < 3; k++) {
      final a = centers[k];
      final b = centers[(k + 1) % 3];
      final mid = (a + b) / 2;
      final path = Path()
        ..moveTo(a.dx, a.dy)
        ..quadraticBezierTo(mid.dx * 1.45, mid.dy * 1.45, b.dx, b.dy);
      for (final m in path.computeMetrics()) {
        canvas.drawPath(
          m.extractPath(0, m.length * link),
          Paint()
            ..style = .stroke
            ..strokeWidth = 1.5
            ..strokeCap = .round
            ..color = _white.withValues(alpha: 0.4),
        );
      }
    }

    final fills = [
      _white.withValues(alpha: 0.96),
      _white.withValues(alpha: 0.78),
      _white.withValues(alpha: 0.9),
    ];
    for (var k = 0; k < 3; k++) {
      final e = segment(
        reveal,
        0.05 + 0.15 * k,
        0.55 + 0.15 * k,
        Curves.easeOutBack,
      );
      if (e <= 0) continue;
      final at = centers[k].translate(
        0,
        math.sin(ambient * _tau + k * 2.1) * r * 0.025,
      );
      final rad = r * 0.27 * e;
      canvas.drawCircle(
        at.translate(0, r * 0.04),
        rad,
        Paint()
          ..color = ink.withValues(alpha: 0.3 * e)
          ..maskFilter = MaskFilter.blur(BlurStyle.normal, r * 0.05),
      );
      canvas.drawCircle(at, rad, Paint()..color = fills[k]);
      _person(canvas, at, rad, ink.withValues(alpha: 0.82));
    }

    final spark = segment(reveal, 0.6, 1, Curves.easeOutBack);
    final twinkle = 0.85 + 0.15 * math.sin(ambient * _tau * 2);
    _spark(canvas, .zero, r * 0.17 * spark * twinkle, spark.clamp(0.0, 1.0));
    _spark(
      canvas,
      Offset(r * 0.8, -r * 0.55),
      r * 0.1 * spark * (1.7 - twinkle),
      0.8 * spark,
    );
    _spark(
      canvas,
      Offset(-r * 0.85, r * 0.35),
      r * 0.07 * spark * twinkle,
      0.65 * spark,
    );
  }

  @override
  bool shouldRepaint(_ScenePainter old) =>
      old.kind != kind ||
      old.reveal != reveal ||
      old.ambient != ambient ||
      old.ink != ink;
}

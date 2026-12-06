import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import 'fusha_backdrop.dart';

class FushaMark extends StatelessWidget {
  const FushaMark({super.key, required this.progress, required this.size});

  final Animation<double> progress;
  final double size;

  @override
  Widget build(BuildContext context) {
    return ExcludeSemantics(
      child: RepaintBoundary(
        child: CustomPaint(
          size: Size.square(size),
          painter: _MarkPainter(progress),
        ),
      ),
    );
  }
}

class _MarkPainter extends CustomPainter {
  _MarkPainter(this.progress) : super(repaint: progress);

  final Animation<double> progress;

  Path _arch(double half, double centerY, double base) => Path()
    ..moveTo(-half, base)
    ..lineTo(-half, centerY)
    ..arcTo(
      Rect.fromCircle(center: Offset(0, centerY), radius: half),
      math.pi,
      math.pi,
      false,
    )
    ..lineTo(half, base);

  Path _partial(Path path, double fraction) {
    final out = Path();
    for (final metric in path.computeMetrics()) {
      out.addPath(metric.extractPath(0, metric.length * fraction), .zero);
    }
    return out;
  }

  @override
  void paint(Canvas canvas, Size size) {
    final v = progress.value;
    final s = size.width;
    final half = s * 0.3;
    final centerY = -s * 0.06;
    final base = s * 0.32;
    final horizon = base * 0.5;
    canvas.translate(s / 2, s / 2);

    for (var k = 0; k < 3; k++) {
      final e = segment(v, 0.3 + 0.1 * k, 0.9 + 0.1 * k);
      if (e == 0) continue;
      final scale = 1.28 + 0.3 * k;
      canvas.drawPath(
        _arch(half * scale, centerY, base + (scale - 1) * half * 0.4),
        Paint()
          ..style = .stroke
          ..strokeWidth = 1.5
          ..strokeCap = .round
          ..color = Colors.white.withValues(alpha: (0.26 - 0.07 * k) * e),
      );
    }

    final outer = segment(v, 0, 0.55, Curves.easeInOutCubic);
    final inner = segment(v, 0.1, 0.62, Curves.easeInOutCubic);
    canvas.drawPath(
      _partial(_arch(half, centerY, base), outer),
      Paint()
        ..style = .stroke
        ..strokeWidth = s * 0.07
        ..strokeCap = .round
        ..color = Colors.white,
    );
    canvas.drawPath(
      _partial(_arch(half * 0.6, centerY + half * 0.12, base), inner),
      Paint()
        ..style = .stroke
        ..strokeWidth = s * 0.03
        ..strokeCap = .round
        ..color = Colors.white.withValues(alpha: 0.55),
    );

    final sun = segment(v, 0.35, 0.8, Curves.easeOutBack);
    final sunRadius = half * 0.34;
    final sunCenter = Offset(0, horizon - sunRadius * 0.15 * sun);
    canvas.save();
    canvas.clipRect(Rect.fromLTRB(-s, -s, s, horizon));
    canvas.drawCircle(
      sunCenter.translate(0, (1 - sun) * sunRadius * 1.4),
      sunRadius * 2.2,
      Paint()
        ..shader =
            RadialGradient(
              colors: [
                Colors.white.withValues(alpha: 0.4 * sun),
                Colors.white.withValues(alpha: 0),
              ],
            ).createShader(
              Rect.fromCircle(center: sunCenter, radius: sunRadius * 2.2),
            ),
    );
    canvas.drawCircle(
      sunCenter.translate(0, (1 - sun) * sunRadius * 1.4),
      sunRadius,
      Paint()..color = Colors.white,
    );
    canvas.restore();

    final line = segment(v, 0.25, 0.65);
    canvas.drawLine(
      Offset(-half * 0.6 * line, horizon),
      Offset(half * 0.6 * line, horizon),
      Paint()
        ..strokeWidth = s * 0.03
        ..strokeCap = .round
        ..color = Colors.white.withValues(alpha: 0.85),
    );
  }

  @override
  bool shouldRepaint(_MarkPainter old) => old.progress != progress;
}

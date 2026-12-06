import 'dart:math' as math;

import 'package:design_system/design_system.dart';
import 'package:material_ui/material_ui.dart';

double segment(
  double t,
  double begin,
  double end, [
  Curve curve = Curves.easeOutCubic,
]) => curve.transform(((t - begin) / (end - begin)).clamp(0.0, 1.0));

Color deepen(Color color, [double amount = 0.35]) =>
    Color.lerp(color, const Color(0xFF000000), amount)!;

const _minWhiteContrast = 4.6;

double whiteContrast(Color c) => 1.05 / (c.computeLuminance() + 0.05);

Color onSceneWorstCase(Color top) {
  final orb = Color.lerp(top, Color.lerp(top, Colors.white, 0.35), 0.35)!;
  return Color.lerp(orb, Colors.white, 0.14)!;
}

Color _legible(Color base) {
  for (var amount = 0.15; amount < 0.9; amount += 0.05) {
    final color = deepen(base, amount);
    if (whiteContrast(onSceneWorstCase(color)) >= _minWhiteContrast) {
      return color;
    }
  }
  return deepen(base, 0.9);
}

List<Color> sceneGradient(BuildContext context, int index) {
  final theme = Theme.of(context);
  final season = theme.extension<AppColorsExtension>()?.season ?? .summer;
  final palette = AppSeasonPalette.of(season, theme.brightness);
  // Summer and winter secondaries are near twins; swapping keeps the seasons apart.
  final swapped = season == .summer;
  final base = switch (index % 3) {
    0 => palette.tint,
    1 => swapped ? palette.tertiary : palette.secondary,
    _ => swapped ? palette.secondary : palette.tertiary,
  };
  final top = _legible(base);
  return [top, deepen(top, 0.4)];
}

class FushaBackdrop extends StatefulWidget {
  const FushaBackdrop({super.key, required this.colors, this.child});

  final List<Color> colors;
  final Widget? child;

  @override
  State<FushaBackdrop> createState() => _FushaBackdropState();
}

class _FushaBackdropState extends State<FushaBackdrop>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(seconds: 14),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (AppMotion.shouldReduceMotion(context)) {
      _controller.stop();
    } else if (!_controller.isAnimating) {
      _controller.repeat();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: .topLeft,
          end: .bottomRight,
          colors: widget.colors,
        ),
      ),
      child: Stack(
        fit: .expand,
        children: [
          RepaintBoundary(
            child: ExcludeSemantics(
              child: CustomPaint(
                painter: _OrbsPainter(_controller, widget.colors.first),
              ),
            ),
          ),
          ?widget.child,
        ],
      ),
    );
  }
}

class _OrbsPainter extends CustomPainter {
  _OrbsPainter(this.animation, this.tint) : super(repaint: animation);

  final Animation<double> animation;
  final Color tint;

  @override
  void paint(Canvas canvas, Size size) {
    const orbs = [
      (0.15, 0.2, 0.55, 0.0),
      (0.85, 0.45, 0.7, 2.1),
      (0.3, 0.9, 0.6, 4.2),
    ];
    final t = animation.value * 2 * math.pi;
    for (final (x, y, r, phase) in orbs) {
      final center = Offset(
        size.width * (x + 0.04 * math.sin(t + phase)),
        size.height * (y + 0.03 * math.cos(t + phase)),
      );
      final radius = size.shortestSide * r;
      final paint = Paint()
        ..shader = RadialGradient(
          colors: [
            Color.lerp(
              tint,
              const Color(0xFFFFFFFF),
              0.35,
            )!.withValues(alpha: 0.35),
            tint.withValues(alpha: 0),
          ],
        ).createShader(Rect.fromCircle(center: center, radius: radius));
      canvas.drawCircle(center, radius, paint);
    }
  }

  @override
  bool shouldRepaint(_OrbsPainter old) => old.tint != tint;
}

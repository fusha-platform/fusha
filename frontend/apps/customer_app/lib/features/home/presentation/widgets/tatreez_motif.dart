import 'package:material_ui/material_ui.dart';

const _star = [
  '....#....',
  '...###...',
  '.#..#..#.',
  '.##.#.##.',
  '#.#####.#',
  '.##.#.##.',
  '.#..#..#.',
  '...###...',
  '....#....',
];

const _gridSize = 9;

class TatreezMotif extends StatelessWidget {
  const TatreezMotif({
    super.key,
    required this.color,
    this.stitch = 4,
    this.rows = 1,
  });

  final Color color;
  final double stitch;
  final int? rows;

  @override
  Widget build(BuildContext context) {
    final height = rows == null ? null : stitch * _gridSize * rows!;
    return ExcludeSemantics(
      child: ClipRect(
        child: SizedBox(
          height: height,
          width: double.infinity,
          child: CustomPaint(painter: _TatreezPainter(color, stitch)),
        ),
      ),
    );
  }
}

class _TatreezPainter extends CustomPainter {
  _TatreezPainter(this.color, this.stitch);

  final Color color;
  final double stitch;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = color;
    final tile = stitch * (_gridSize + 1);
    final inset = stitch * 0.12;
    final radius = Radius.circular(stitch * 0.2);

    for (var y = 0.0, row = 0; y < size.height; y += tile, row++) {
      final shift = row.isOdd ? tile / 2 : 0.0;
      for (var x = shift - tile; x < size.width; x += tile) {
        for (var r = 0; r < _gridSize; r++) {
          for (var c = 0; c < _gridSize; c++) {
            if (_star[r][c] != '#') continue;
            canvas.drawRRect(
              RRect.fromRectAndRadius(
                Rect.fromLTWH(
                  x + c * stitch + inset,
                  y + r * stitch + inset,
                  stitch - inset * 2,
                  stitch - inset * 2,
                ),
                radius,
              ),
              paint,
            );
          }
        }
      }
    }
  }

  @override
  bool shouldRepaint(_TatreezPainter old) =>
      old.color != color || old.stitch != stitch;
}

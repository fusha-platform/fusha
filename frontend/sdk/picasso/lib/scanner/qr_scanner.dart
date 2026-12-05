import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/text_styles.dart';
import 'package:picasso/widgets/common/general_button.dart';
import 'package:picasso/widgets/common/title_text_field_widget.dart';

class QrScanner extends StatefulWidget {
  final String title;
  final Function(String) onScanCompleted;
  final String invaildFormatMessage;
  final String textFiledTitle;
  final String textFiledHint;

  final String buttonTitle;

  /// Shape the typed value must have. Defaults to the waybill id the scanner
  /// was written for; pass your own when the code is a different shape.
  final RegExp? pattern;

  /// Grouping applied while typing. Must be given together with [pattern] —
  /// the default blocks would mangle a code of any other shape.
  final List<TextInputFormatter>? inputFormatters;

  const QrScanner({
    super.key,
    required this.title,
    required this.onScanCompleted,
    required this.invaildFormatMessage,
    required this.textFiledTitle,
    required this.textFiledHint,
    required this.buttonTitle,
    this.pattern,
    this.inputFormatters,
  });

  @override
  State<QrScanner> createState() => _QrScannerState();
}

class _QrScannerState extends State<QrScanner> {
  static final _waybillPattern = RegExp(r'^[A-Za-z0-9]{8}(-[A-Za-z0-9]{4}){3}-[A-Za-z0-9]{12}$');

  // Manual input
  final _manualController = TextEditingController();
  final _manualFocus = FocusNode();

  final ValueNotifier<bool> _isTyping = ValueNotifier<bool>(false);

  @override
  void initState() {
    super.initState();
    _manualFocus.addListener(
      () {
        _isTyping.value = _manualFocus.hasFocus;
      },
    );
  }

  @override
  void dispose() {
    _manualController.dispose();
    _manualFocus.dispose();
    _isTyping.dispose();
    super.dispose();
  }

  void _submitManual() {
    final text = _manualController.text.trim();

    if (!(widget.pattern ?? _waybillPattern).hasMatch(text)) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
          elevation: 2,
          behavior: SnackBarBehavior.floating,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
          margin: const EdgeInsets.only(
            bottom: 20,
            left: 20,
            right: 20,
          ),
          content: Text(
            widget.invaildFormatMessage,
            style: t7w500.copyWith(
              color: sl<Config>().theme!.superWhite,
            ),
          ),
          backgroundColor: sl<Config>().theme!.red1,
        ),
      );
      return;
    }

    _close(text);
  }

  void _cancelTyping() {
    _manualFocus.unfocus();
    _manualController.clear();
    _isTyping.value = false;
  }

  void _handleQrDetect(String value) => _close(value);

  void _close(String value) {
    Navigator.of(context).pop();
    widget.onScanCompleted(value);
  }

  @override
  Widget build(BuildContext context) {
    final theme = sl<Config>().theme!;
    return Scaffold(
      appBar: AppBar(
        centerTitle: true,
        title: Text(
          widget.title,
          style: t5w900.copyWith(
            color: theme.superWhite,
          ),
        ),
      ),
      body: Stack(
        children: [
          RepaintBoundary(
            child: _CameraView(onDetect: _handleQrDetect),
          ),
          Positioned.fill(
            child: IgnorePointer(
              child: ValueListenableBuilder<bool>(
                valueListenable: _isTyping,
                builder: (context, typing, _) {
                  return AnimatedOpacity(
                    opacity: typing ? 0.8 : 0.0,
                    duration: Duration.zero,
                    child: ColoredBox(
                      color: sl<Config>().theme!.superBlack,
                    ),
                  );
                },
              ),
            ),
          ),
          Align(
            alignment: Alignment.bottomCenter,
            child: SafeArea(
              top: false,
              child: Container(
                margin: const EdgeInsets.all(20),
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: sl<Config>().theme!.white0,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  spacing: 10,
                  children: [
                    TitleWithTextField(
                      textTitle: widget.textFiledTitle,
                      textFiledHint: widget.textFiledHint,
                      controller: _manualController,
                      focusNode: _manualFocus,
                      keyboardType: TextInputType.visiblePassword,
                      textInputAction: TextInputAction.done,
                      onFieldSubmitted: (_) {
                        _manualFocus.unfocus();
                        _submitManual();
                      },
                      inputFormatters: widget.inputFormatters ??
                          [
                            FilteringTextInputFormatter.allow(
                              RegExp(r'[A-Za-z0-9\-]'),
                            ),
                            WaybillDashFormatter(blocks: const [8, 4, 4, 4, 12]),
                            LengthLimitingTextInputFormatter(
                              8 + 4 + 4 + 4 + 12 + 4,
                            ),
                          ],
                      suffixIcon: IconButton(
                        icon: const Icon(Icons.close),
                        onPressed: _cancelTyping,
                      ),
                    ),
                    GeneralButton(
                      onPressed: _submitManual,
                      child: Text(
                        widget.buttonTitle,
                        style: t7w900.copyWith(
                          color: sl<Config>().theme!.white0,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _CameraView extends StatefulWidget {
  const _CameraView({required this.onDetect});
  final void Function(String) onDetect;

  @override
  State<_CameraView> createState() => _CameraViewState();
}

class _CameraViewState extends State<_CameraView> {
  final MobileScannerController _controller = MobileScannerController(autoStart: true);

  bool _done = false;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MobileScanner(
      controller: _controller,
      fit: BoxFit.fill,
      scanWindow: Rect.fromCenter(
        center: Offset(
          MediaQuery.of(context).size.width / 2,
          MediaQuery.of(context).size.height / 2,
        ),
        width: 400,
        height: 400,
      ),
      onDetect: (capture) {
        if (_done) return;
        final barcodes = capture.barcodes;
        final value = barcodes.isNotEmpty ? barcodes.first.rawValue : null;
        if (value != null && value.isNotEmpty) {
          _done = true;
          widget.onDetect(value);
        }
      },
      overlayBuilder: (context, constraints) {
        return Center(
          child: Container(
            width: constraints.maxWidth * 0.6,
            height: constraints.maxWidth * 0.6,
            decoration: BoxDecoration(
              border: Border.all(color: Colors.transparent, width: 1),
            ),
            child: Stack(
              children: const [
                Positioned(
                  top: 0,
                  left: 0,
                  child: _CornerBox(alignment: Alignment.topLeft),
                ),
                Positioned(
                  top: 0,
                  right: 0,
                  child: _CornerBox(alignment: Alignment.topRight),
                ),
                Positioned(
                  bottom: 0,
                  left: 0,
                  child: _CornerBox(alignment: Alignment.bottomLeft),
                ),
                Positioned(
                  bottom: 0,
                  right: 0,
                  child: _CornerBox(alignment: Alignment.bottomRight),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _CornerBox extends StatelessWidget {
  final Alignment alignment;
  const _CornerBox({required this.alignment});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 40,
      height: 40,
      child: CustomPaint(painter: CornerPainter(alignment: alignment)),
    );
  }
}

class WaybillDashFormatter extends TextInputFormatter {
  WaybillDashFormatter({required this.blocks});
  final List<int> blocks;

  int get _maxRawLength => blocks.fold(0, (a, b) => a + b);
  int get _maxFormattedLength => _maxRawLength + (blocks.length - 1);

  String _formatFromRaw(String raw) {
    final b = StringBuffer();
    int i = 0;
    for (int bi = 0; bi < blocks.length && i < raw.length; bi++) {
      final cnt = blocks[bi];
      final end = (i + cnt <= raw.length) ? i + cnt : raw.length;
      b.write(raw.substring(i, end));
      i = end;
      final sumTillHere = blocks.take(bi + 1).reduce((a, c) => a + c);
      if (i == sumTillHere && bi < blocks.length - 1 && i <= raw.length) {
        b.write('-');
      }
    }
    return b.toString();
  }

  int _rawIndexAtFormattedCursor(String formatted, int cursor) {
    int rawIdx = 0;
    for (int i = 0; i < cursor && i < formatted.length; i++) {
      if (_isAlphaNum(formatted.codeUnitAt(i))) rawIdx++;
    }
    return rawIdx;
  }

  int _formattedCursorAtRawIndex(String formatted, int rawIdx) {
    int seen = 0;
    for (int i = 0; i <= formatted.length; i++) {
      if (i == formatted.length) return i;
      final c = formatted.codeUnitAt(i);
      if (_isAlphaNum(c)) {
        if (seen == rawIdx) return i;
        seen++;
      }
      if (seen == rawIdx && !_isAlphaNum(c)) {
        return i;
      }
    }
    return formatted.length;
  }

  bool _isAlphaNum(int code) {
    final isNum = code >= 48 && code <= 57;
    final isUp = code >= 65 && code <= 90;
    final isLow = code >= 97 && code <= 122;
    return isNum || isUp || isLow;
  }

  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    if (newValue.text.length > _maxFormattedLength && newValue.text.length > oldValue.text.length) {
      return oldValue;
    }

    final wasDeletion =
        newValue.text.length < oldValue.text.length || (newValue.selection.baseOffset < oldValue.selection.baseOffset);

    final newRaw = newValue.text.replaceAll(RegExp(r'[^A-Za-z0-9]'), '');
    final clippedRaw = newRaw.length > _maxRawLength ? newRaw.substring(0, _maxRawLength) : newRaw;

    var formatted = _formatFromRaw(clippedRaw);

    int desiredRawIdx = _rawIndexAtFormattedCursor(newValue.text, newValue.selection.baseOffset);

    if (desiredRawIdx > clippedRaw.length) desiredRawIdx = clippedRaw.length;

    if (wasDeletion) {
      if (formatted.isNotEmpty) {
        final fc = _formattedCursorAtRawIndex(formatted, desiredRawIdx);
        if (fc > 0 && formatted[fc - 1] == '-') {
          if (desiredRawIdx > 0) desiredRawIdx--;
          formatted = _formatFromRaw(
            clippedRaw.substring(0, desiredRawIdx) + clippedRaw.substring(desiredRawIdx),
          );
        }
      }
    }

    final newCursor = () {
      final idx = _formattedCursorAtRawIndex(formatted, desiredRawIdx);
      final completedSums = <int>[];
      int s = 0;
      for (final b in blocks) {
        s += b;
        completedSums.add(s);
      }
      if (!wasDeletion && completedSums.contains(desiredRawIdx) && desiredRawIdx < _maxRawLength) {
        if (idx < formatted.length && formatted[idx] == '-') {
          return idx + 1;
        }
      }
      return idx;
    }();

    return TextEditingValue(
      text: formatted,
      selection: TextSelection.collapsed(offset: newCursor.clamp(0, formatted.length)),
      composing: TextRange.empty,
    );
  }
}

class CornerPainter extends CustomPainter {
  final Alignment alignment;
  CornerPainter({required this.alignment});

  @override
  void paint(Canvas canvas, Size size) {
    const double cornerLength = 25.0;

    final paint = Paint()
      ..color = sl<Config>().theme!.customerColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = 6
      ..strokeCap = StrokeCap.butt;

    final path = Path();

    if (alignment == Alignment.topLeft) {
      path
        ..moveTo(0, cornerLength)
        ..lineTo(0, 0)
        ..lineTo(cornerLength, 0);
    } else if (alignment == Alignment.topRight) {
      path
        ..moveTo(size.width - cornerLength, 0)
        ..lineTo(size.width, 0)
        ..lineTo(size.width, cornerLength);
    } else if (alignment == Alignment.bottomLeft) {
      path
        ..moveTo(0, size.height - cornerLength)
        ..lineTo(0, size.height)
        ..lineTo(cornerLength, size.height);
    } else if (alignment == Alignment.bottomRight) {
      path
        ..moveTo(size.width - cornerLength, size.height)
        ..lineTo(size.width, size.height)
        ..lineTo(size.width, size.height - cornerLength);
    }

    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

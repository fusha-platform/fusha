import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:material_ui/material_ui.dart';
import 'package:qr_flutter/qr_flutter.dart';

const Color _qrForeground = Color(0xFF0B4D26);
const Color _qrEye = Color(0xFF7A1216);
const Color _qrBackground = Color(0xFFFDF3C9);

class QrCodeView extends StatelessWidget {
  final QrCode qr;
  final double size;

  const QrCodeView({
    super.key,
    required this.qr,
    this.size = 220,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.all(size * 0.07),
      decoration: BoxDecoration(
        color: _qrBackground,
        borderRadius: BorderRadius.circular(size * 0.09),
      ),
      child: QrImageView.withQr(
        qr: qr,
        size: size,
        padding: EdgeInsets.zero,
        backgroundColor: _qrBackground,
        eyeStyle: const QrEyeStyle(eyeShape: QrEyeShape.square, color: _qrEye),
        dataModuleStyle: const QrDataModuleStyle(
          dataModuleShape: QrDataModuleShape.square,
          color: _qrForeground,
        ),
      ),
    );
  }
}

/// PNG bytes for [qr], matching what [QrCodeView] draws.
///
/// [QrPainter] paints modules only, so the ground and the quiet zone are
/// drawn here — a transparent, margin-less PNG is a code most scanners refuse.
/// Returns null if rasterising fails; callers surface their own message.
Future<Uint8List?> qrCodeToPng(QrCode qr, {double size = 1024}) async {
  final quietZone = size * 0.0625;

  try {
    // gapless defaults to false on the painter and true on the view, so it is
    // set explicitly to keep the export identical to the preview.
    final painter = QrPainter.withQr(
      qr: qr,
      gapless: true,
      eyeStyle: const QrEyeStyle(eyeShape: QrEyeShape.square, color: _qrEye),
      dataModuleStyle: const QrDataModuleStyle(
        dataModuleShape: QrDataModuleShape.square,
        color: _qrForeground,
      ),
    );

    final recorder = ui.PictureRecorder();
    final canvas = Canvas(recorder, Rect.fromLTWH(0, 0, size, size));

    canvas.drawRect(Rect.fromLTWH(0, 0, size, size), Paint()..color = _qrBackground);
    canvas.translate(quietZone, quietZone);
    painter.paint(canvas, Size(size - quietZone * 2, size - quietZone * 2));

    final picture = recorder.endRecording();
    final image = await picture.toImage(size.toInt(), size.toInt());
    final data = await image.toByteData(format: ui.ImageByteFormat.png);

    image.dispose();
    picture.dispose();

    return data?.buffer.asUint8List();
  } catch (_) {
    return null;
  }
}

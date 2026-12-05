import 'dart:io';
import 'dart:ui';

import 'package:cross_file/cross_file.dart';
import 'package:image/image.dart';

class PicassoImageUtils {
  static Future<XFile> cropImage({
    required XFile image,
    required Offset startPosition,
    required Size newImageSize,
    required Size screenSize,
  }) async {
    Image? decodedImage = decodeJpg(await image.readAsBytes());

    Image? resizedImage = copyResize(
      decodedImage!,
      height: screenSize.height.toInt(),
    );

    Offset actualOffset = Offset(
      ((screenSize.width - newImageSize.width) / 2) + ((resizedImage.width - screenSize.width) / 2),
      startPosition.dy,
    );

    Image? croppedImage = copyCrop(
      resizedImage,
      x: actualOffset.dx.toInt(),
      y: actualOffset.dy.toInt(),
      width: newImageSize.width.toInt(),
      height: newImageSize.height.toInt(),
    );

    File imageFile = File(image.path)..writeAsBytes(encodeJpg(croppedImage));

    return XFile(imageFile.path);
  }
}

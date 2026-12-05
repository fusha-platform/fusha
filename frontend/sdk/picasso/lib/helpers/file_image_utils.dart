import 'dart:io';
import 'dart:typed_data';
import 'dart:ui';

import 'package:flutter_image_compress/flutter_image_compress.dart';
import 'package:image/image.dart' as image;

class ProcessedImageF {
  final File file;
  final Size size;

  ProcessedImageF({
    required this.file,
    required this.size,
  });
}

extension FileImageExtension on File {
  Future<File> prepareImageForUpload({required int compressPercentage}) async {
    final ProcessedImageF pngImage = await convertToPNG();

    Uint8List imageBytes = await pngImage.file.readAsBytes();

    Uint8List compressedImageBytes = await FlutterImageCompress.compressWithList(
      imageBytes,
      quality: compressPercentage,
      minHeight: pngImage.size.height.toInt(),
      minWidth: pngImage.size.width.toInt(),
    );

    return File(path).writeAsBytes(compressedImageBytes);
  }

  Future<ProcessedImageF> convertToPNG() async {
    final image.Image resizedImage = await resizeImage();

    Uint8List pngImageBytes = Uint8List.fromList(image.encodePng(resizedImage));

    final File pngFile = File(path);
    pngFile.writeAsBytesSync(pngImageBytes);

    return ProcessedImageF(
      file: pngFile,
      size: Size(
        resizedImage.width.toDouble(),
        resizedImage.height.toDouble(),
      ),
    );
  }

  Future<image.Image> resizeImage() async {
    final Uint8List fileBytes = await readAsBytes();
    final image.Image decodedImage = image.decodeImage(fileBytes)!;

    final image.Image thumbnail = image.copyResize(
      decodedImage,
      width: decodedImage.width,
    );

    return thumbnail;
  }

  Future<File> convertAndCompressToJpeg({
    required int compressPercentage,
    int? minWidth,
    int? minHeight,
  }) async {
    // Original bytes
    final Uint8List originalBytes = await readAsBytes();

    final image.Image? decoded = image.decodeImage(originalBytes);
    if (decoded == null) {
      throw Exception("Failed to decode image");
    }

    // Determine target dimensions – use original when not provided.
    final int targetWidth = minWidth ?? decoded.width;
    final int targetHeight = minHeight ?? decoded.height;

    // Choose format based on extension.
    final String extension = path.split('.').last.toLowerCase();
    final CompressFormat format = extension == 'png' ? CompressFormat.png : CompressFormat.jpeg;

    final int quality = compressPercentage.clamp(0, 100);

    // Compress using flutter_image_compress.
    final Uint8List compressed = await FlutterImageCompress.compressWithList(
      originalBytes,
      quality: quality,
      minWidth: targetWidth,
      minHeight: targetHeight,
      format: format,
    );

    // Update path if converting to JPEG.
    // String newPath = path;
    // if (format == CompressFormat.jpeg && !(extension == 'jpg' || extension == 'jpeg')) {
    //   newPath = path.replaceAll(RegExp(r'\.[A-Za-z0-9]+'), '.jpg');
    // }

    // Write the compressed bytes to disk (possibly new path).
    final File output = File(path);
    await output.writeAsBytes(compressed, flush: true);

    return output;
  }
}

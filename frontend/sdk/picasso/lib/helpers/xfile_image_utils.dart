import 'dart:io';
import 'dart:typed_data';
import 'dart:ui';

import 'package:flutter_image_compress/flutter_image_compress.dart';
import 'package:image/image.dart' as image;
import 'package:image/image.dart';
import 'package:path_provider/path_provider.dart';

class ProcessedImage {
  final XFile file;
  final Size size;

  ProcessedImage({
    required this.file,
    required this.size,
  });
}

extension XFileX on XFile {
  Future<XFile> prepareImageForUpload({
    required int compressPercentage,
    int? minHeight,
    int? minWidth,
  }) async {
    final ProcessedImage pngImage = await convertToPNG();

    Uint8List image = await pngImage.file.readAsBytes();

    Uint8List compressedImageBytes = await FlutterImageCompress.compressWithList(
      image,
      quality: compressPercentage,
      minHeight: minHeight ?? pngImage.size.height.toInt(),
      minWidth: minWidth ?? pngImage.size.width.toInt(),
    );

    return XFile.fromData(compressedImageBytes, path: path);
  }

  Future<ProcessedImage> convertToPNG() async {
    final Image resizedImage = await resizeImage();

    Uint8List pngImageBytes = image.encodePng(resizedImage);

    return ProcessedImage(
      file: XFile.fromData(pngImageBytes, path: path),
      size: Size(
        resizedImage.width.toDouble(),
        resizedImage.height.toDouble(),
      ),
    );
  }

  Future<Image> resizeImage() async {
    final decodedImage = image.decodeImage(await readAsBytes())!;
    final Image thumbnail = image.copyResize(
      decodedImage,
      width: decodedImage.width,
    );

    return thumbnail;
  }

  Future<XFile> convertAndCompressImage({
    required int compressPercentage,
    int? minWidth,
    int? minHeight,
  }) async {
    // Read the raw bytes first.
    final Uint8List originalBytes = await readAsBytes();

    // Attempt to decode – needed to get original dimensions when caller
    // doesn't provide any and to ensure the file is a valid image.
    final Image? decoded = image.decodeImage(originalBytes);
    if (decoded == null) {
      throw Exception("Failed to decode image");
    }

    // Determine target dimensions – fall back to original if none provided.
    final int targetWidth = minWidth ?? decoded.width;
    final int targetHeight = minHeight ?? decoded.height;

    // Decide which compression format to use based on the file extension.
    final String extension = path.split('.').last.toLowerCase();
    final CompressFormat format = extension == 'png' ? CompressFormat.png : CompressFormat.jpeg;

    // Clamp quality to the valid range.
    final int quality = compressPercentage.clamp(0, 100);

    // Perform the compression.
    final Uint8List compressedBytes = await FlutterImageCompress.compressWithList(
      originalBytes,
      quality: quality,
      minWidth: targetWidth,
      minHeight: targetHeight,
      format: format,
    );

    // Write compressed bytes to a temporary file on disk
    // to avoid cache issue
    final Directory tempDir = await getTemporaryDirectory();
    final String fileName = 'compressed_${DateTime.now().millisecondsSinceEpoch}.jpg';
    final File tempFile = File('${tempDir.path}/$fileName');

    await tempFile.writeAsBytes(compressedBytes);

    return XFile(tempFile.path);
  }
}

import 'dart:io';
import 'dart:typed_data';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:material_ui/material_ui.dart';
import 'package:image_picker/image_picker.dart';
import 'package:picasso/models/config.dart';

import '../../di/injection_container.dart';

class FileImageBuilder extends StatelessWidget {
  final XFile image;
  final BoxFit? fit;
  final double? width, height;

  const FileImageBuilder({
    super.key,
    required this.image,
    this.fit = BoxFit.cover,
    this.width,
    this.height,
  });

  @override
  Widget build(BuildContext context) {
    if (kIsWeb) {
      // For web, use FutureBuilder to read the bytes and display with Image.memory
      return FutureBuilder<Uint8List>(
        future: image.readAsBytes(),
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.done && snapshot.data != null) {
            return Image.memory(
              snapshot.data!,
              width: width,
              height: height,
              fit: fit,
              errorBuilder: (_, error, trace) {
                return Icon(
                  Icons.broken_image_rounded,
                  color: sl<Config>().theme!.grey0,
                  size: 30,
                );
              },
            );
          } else {
            return SizedBox(
              width: width,
              height: height,
              child: const Center(child: CircularProgressIndicator()),
            );
          }
        },
      );
    } else {
      return Image.file(
        File(image.path),
        fit: fit,
        width: width,
        height: height,
        errorBuilder: (_, error, trace) {
          return Icon(
            Icons.broken_image_rounded,
            color: sl<Config>().theme!.grey0,
            size: 30,
          );
        },
      );
    }
  }
}

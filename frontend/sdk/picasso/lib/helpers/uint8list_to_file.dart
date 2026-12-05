import 'dart:io';
import 'package:flutter/foundation.dart';
import '../exports.dart';

extension Uint8ListToFile on Uint8List {
  Future<File> uInt8ListToFile() async {
    final tempDir = await getTemporaryDirectory();

    DateTime now = DateTime.now();
    String fileName = '${now.year}-${now.month}-${now.day}-${now.second}-${now.millisecond}';

    File file = await File('${tempDir.path}/$fileName.png').create();
    file.writeAsBytesSync(this);
    return file;
  }

  Future<XFile> uInt8ListToXFile() async {
    if (kIsWeb) {
      DateTime now = DateTime.now();

      String fileName = '${now.year}-${now.month}-${now.day}-${now.second}-${now.millisecond}.png';

      return XFile.fromData(this, name: fileName, mimeType: 'image/png');
    } else {
      final tempDir = await getTemporaryDirectory();
      DateTime now = DateTime.now();

      String fileName = 'Image_${now.year}-${now.month}-${now.day}-${now.second}-${now.millisecond}';
      File file = await File('${tempDir.path}/$fileName.png').create();

      file.writeAsBytesSync(this);
      return XFile(file.path);
    }
  }

  Future<XFile> uInt8ListToXFileWithFName({
    required String fileName,
  }) async {
    if (kIsWeb) {
      return XFile.fromData(this, name: fileName, mimeType: 'image/png');
    } else {
      final tempDir = await getTemporaryDirectory();

      File file = await File('${tempDir.path}/$fileName.png').create();

      file.writeAsBytesSync(this);
      return XFile(file.path);
    }
  }
}

extension ListOfUint8ListToXFile on List<Uint8List> {
  Future<List<XFile>> listOfuInt8ListToXFile() async {
    List<XFile> convertedFiles = [];

    if (kIsWeb) {
      for (int i = 0; i < length; i++) {
        final Uint8List byte = this[i];
        final DateTime now = DateTime.now();
        final String fileName = '${now.year}-${now.month}-${now.day}-${now.second}-${now.millisecond}-$i.png';

        convertedFiles.add(
          XFile.fromData(
            byte,
            name: fileName,
            mimeType: 'image/png',
          ),
        );
      }
    }

    return convertedFiles;
  }
}

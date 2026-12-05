import 'package:file_picker/file_picker.dart';
import 'package:picasso/exports.dart';

Future<List<XFile>> multiplePickFiles({List<String>? allowedExtensions}) async {
  final files = await FilePicker.pickFiles(
    type: FileType.custom,
    allowedExtensions: allowedExtensions ?? ['pdf', 'doc'],
  );

  return files.where((file) => file.path != null).map((file) => XFile(file.path!)).toList();
}

Future<XFile?> pickSingleFile({
  List<String>? allowedExtensions,
}) async {
  PlatformFile? file = await FilePicker.pickFile(
    type: FileType.custom,
    allowedExtensions: allowedExtensions ?? ['pdf', 'doc'],
  );

  if (file?.path != null) {
    return XFile(file!.path!);
  }

  return null;
}

Future<XFile?> pickSingleFileWeb() async {
  return _pickSingleFileWithData(allowedExtensions: ['pdf', 'doc']);
}

Future<XFile?> pickSingleFileExcelWeb() async {
  return _pickSingleFileWithData(allowedExtensions: ['xlsx']);
}

Future<List<XFile>> pickMultipleFilesWeb({List<String>? allowedExtensions}) async {
  final pickedFiles = await FilePicker.pickFiles(
    type: FileType.custom,
    allowedExtensions: allowedExtensions ?? ['pdf', 'doc'],
  );

  final files = <XFile>[];
  for (final file in pickedFiles) {
    final xFile = await _toXFileWithData(file);
    if (xFile != null) files.add(xFile);
  }
  return files;
}

Future<XFile?> _pickSingleFileWithData({required List<String> allowedExtensions}) async {
  PlatformFile? file = await FilePicker.pickFile(
    type: FileType.custom,
    allowedExtensions: allowedExtensions,
  );

  if (file == null) return null;
  return _toXFileWithData(file);
}

Future<XFile?> _toXFileWithData(PlatformFile file) async {
  try {
    final bytes = await file.readAsBytes();
    return XFile.fromData(bytes, name: file.name, mimeType: _extensionOf(file.name));
  } on StateError {
    return null;
  }
}

/// The extension of [fileName] without the dot, or `null` when it has none.
String? _extensionOf(String fileName) {
  final dotIndex = fileName.lastIndexOf('.');
  if (dotIndex <= 0 || dotIndex == fileName.length - 1) return null;
  return fileName.substring(dotIndex + 1);
}

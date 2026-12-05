import 'package:flutter/foundation.dart';
import 'package:image_picker/image_picker.dart';
import 'package:image_picker_web/image_picker_web.dart';
import 'package:picasso/helpers/uint8list_to_file.dart';

class WebImagePickerService {
  Future<XFile?> pickImageFromWebGallery() async {
    XFile? imageFile;
    if (kIsWeb) {
      Uint8List? bytesFromPicker = await ImagePickerWeb.getImageAsBytes();
      imageFile = await bytesFromPicker?.uInt8ListToXFile();
    }
    return imageFile;
  }

  Future<List<XFile>?> pickListOfImagesOrVideosFromWebGallary({int? numberOfImages}) async {
    List<XFile>? imageFiles;
    List<Uint8List>? bytesFromPicker = await ImagePickerWeb.getMultiImagesAsBytes();
    imageFiles = await bytesFromPicker?.listOfuInt8ListToXFile();
    return imageFiles;
  }
}

import 'package:image_picker/image_picker.dart';

class ImagePickerService {
  final ImagePicker _picker = ImagePicker();

  Future<XFile?> pickImageFromGallery() async {
    XFile? imageFile;

    imageFile = await _picker.pickImage(
      source: ImageSource.gallery,
    );

    return imageFile;
  }

  Future<XFile?> pickImageFromCamera() async {
    XFile? imageFile;
    imageFile = await _picker.pickImage(
      source: ImageSource.camera,
    );
    return imageFile;
  }

  Future<List<XFile>?> pickListOfImagesFromCamera() async {
    List<XFile>? imageFiles = [];
    XFile? pickedFile = await _picker.pickImage(
      source: ImageSource.camera,
    );
    if (pickedFile != null) {
      imageFiles.add(pickedFile);
    }
    return imageFiles;
  }

  Future<List<XFile>?> pickListOfImagesFromGallary() async {
    List<XFile>? imageFiles;
    imageFiles = await _picker.pickMultiImage();
    return imageFiles;
  }

  Future<List<XFile>?> pickListOfImagesOrVideosFromGallary({int? numberOfImages}) async {
    List<XFile>? imageFiles;
    imageFiles = await _picker.pickMultipleMedia(
      limit: numberOfImages ?? 3,
    );
    return imageFiles;
  }
}

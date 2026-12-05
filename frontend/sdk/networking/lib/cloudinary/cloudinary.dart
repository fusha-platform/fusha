import 'dart:developer';
import 'package:dio/dio.dart' as dio;
import 'package:flutter/foundation.dart';
import 'package:networking/networking.dart';
import 'package:picasso/exports.dart';
import 'enums/cloudinary_base_url_type.dart';
import 'enums/cloudinary_resource_type.dart';
import 'models/cloudinary_response.dart';
import 'utils.dart';

String buildFolderPath({
  required String category,
  required String folderName,

  /// In case assets for customer we will use Store Id, In case PPM and Job we will use JobId else userId
  required String domainName,
  required String envName,
}) {
  return "$domainName/$envName/$category/$folderName";
}

class Cloudinary {
  final String? apiKey;
  final String? apiSecret;
  final String cloudName;
  final String? uploadPreset;
  final CloudinaryBaseUrlType baseUrlType;

  late final APIClient _dioClient;

  Cloudinary({
    this.apiKey,
    this.apiSecret,
    this.uploadPreset,
    required this.cloudName,
    required this.baseUrlType,
  }) {
    _dioClient = APIClient(
      baseURL: baseUrl,
    );
  }

  String get baseUrl => baseUrlType.value + cloudName;

  Future<CloudinaryResponse> uploadImageWithSignature({
    required XFile file,
    required String category,
    required String folderName,
    Map<String, dynamic>? additionalParams,
  }) async {
    try {
      final folderPath = buildFolderPath(
        category: category,
        folderName: folderName,
        domainName: uploadPreset!.split('_').first,
        envName: uploadPreset!.split('_').last,
      );

      final params = {
        'timestamp': DateTime.now().millisecondsSinceEpoch ~/ 1000,
        'folder': folderPath,
        if (additionalParams != null) ...additionalParams,
      };

      final signature = Utils().generateSignature(
        params: params,
        apiSecret: apiSecret ?? '',
      );

      dio.MultipartFile fileConverter = await dio.MultipartFile.fromFile(
        file.path,
        filename: file.name,
      );

      final data = {
        'file': fileConverter,
        'api_key': apiKey,
        'timestamp': params['timestamp'],
        'signature': signature,
        'folder': folderPath,
        'upload_preset': uploadPreset ?? 'new_images_uploaded_signed',
        if (additionalParams != null) ...additionalParams,
      };

      final response = await _dioClient.post(
        '/${CloudinaryResourceType.image.value}/upload',
        formDataIsEnabled: true,
        body: data,
      );

      CloudinaryResponse cloudinaryRes = CloudinaryResponse.fromJson(response.data);

      return cloudinaryRes;
    } catch (e) {
      throw Exception('Signed image upload failed: $e');
    }
  }

  Future<CloudinaryResponse> uploadImageUnsigned({
    required XFile file,
    required String category,
    required String folderName,
    Map<String, dynamic>? additionalParams,
  }) async {
    try {
      final folderPath = buildFolderPath(
        category: category,
        folderName: folderName,
        domainName: uploadPreset!.split('_').first,
        envName: uploadPreset!.split('_').last,
      );

      dio.MultipartFile fileConverter;

      // Check if running on web
      if (kIsWeb) {
        final bytes = await file.readAsBytes();
        fileConverter = dio.MultipartFile.fromBytes(
          bytes,
          filename: file.name,
        );
      } else {
        fileConverter = await dio.MultipartFile.fromFile(
          file.path,
          filename: file.name,
        );
      }

      final data = {
        'file': fileConverter,
        'upload_preset': uploadPreset ?? '_Development',
        'api_key': apiKey,
        'folder': folderPath,
        if (additionalParams != null) ...additionalParams,
      };

      final response = await _dioClient.post(
        '/${CloudinaryResourceType.image.value}/upload',
        formDataIsEnabled: true,
        body: data,
      );

      log(response.toString(), name: 'Cloudinary upload Unsigned Image');
      CloudinaryResponse cloudinaryRes = CloudinaryResponse.fromJson(response.data);

      return cloudinaryRes;
    } catch (e) {
      throw Exception('Unsigned image upload failed: $e');
    }
  }

  Future<bool> deleteImageUnsigned({
    required String publicId,
  }) async {
    try {
      final response = await _dioClient.delete(
        'https://$apiKey:$apiSecret@api.cloudinary.com/v1_1/$cloudName/resources/image/upload',
        body: {
          'public_id': publicId,
        },
      );

      log(response.toString(), name: 'Delete Unsigned Image');

      return response.statusCode == 200;
    } catch (e) {
      throw Exception('Unsigned image deletion failed: $e');
    }
  }

  Future<bool> deleteImageSigned({
    required String publicId,
  }) async {
    try {
      final params = {
        'public_id': publicId,
        'timestamp': DateTime.now().millisecondsSinceEpoch ~/ 1000,
      };

      final signature = Utils().generateSignature(
        params: params,
        apiSecret: apiSecret ?? '',
      );

      final data = {
        'public_id': params['public_id'],
        'api_key': apiKey,
        'timestamp': params['timestamp'],
        'signature': signature,
      };

      final response = await _dioClient.post(
        '/${CloudinaryResourceType.image.value}/destroy',
        body: data,
      );

      log(response.toString(), name: 'Delete signed Image');

      return response.statusCode == 200;
    } catch (e) {
      throw Exception('Signed image deletion failed: $e');
    }
  }

  Future<CloudinaryResponse> uploadPDFUnsigned({
    required XFile file,
    required String category,
    required String folderName,
    Map<String, dynamic>? additionalParams,
  }) async {
    try {
      final folderPath = buildFolderPath(
        category: category,
        folderName: folderName,
        domainName: uploadPreset!.split('_').first,
        envName: uploadPreset!.split('_').last,
      );

      log('Uploading PDF to folder: $folderPath', name: 'Cloudinary PDF Upload');
      log('Category: $category, TicketId: $folderName', name: 'Cloudinary PDF Upload');
      log('File name: ${file.name}', name: 'Cloudinary PDF Upload');

      dio.MultipartFile fileConverter = await dio.MultipartFile.fromFile(
        file.path,
        filename: file.name,
        contentType: dio.DioMediaType('application', 'pdf'),
      );

      final data = {
        'file': fileConverter,
        'upload_preset': uploadPreset ?? '_Development',
        'folder': folderPath,
        'api_key': apiKey,
        if (additionalParams != null) ...additionalParams,
      };

      log('Upload data keys: ${data.keys}', name: 'Cloudinary PDF Upload');
      log('Folder parameter: $folderPath', name: 'Cloudinary PDF Upload');

      // Use the image endpoint - Cloudinary can handle PDFs through image endpoint
      final response = await _dioClient.post(
        '/${CloudinaryResourceType.raw.value}/upload',
        formDataIsEnabled: true,
        body: data,
      );

      CloudinaryResponse cloudinaryRes = CloudinaryResponse.fromJson(response.data);

      return cloudinaryRes;
    } catch (e) {
      log('Upload error: $e', name: 'Cloudinary Upload Error');
      throw Exception('Unsigned PDF upload failed: $e');
    }
  }

  Future<CloudinaryResponse> uploadPDFUnsignedWeb({
    required XFile file,
    Map<String, dynamic>? additionalParams,
  }) async {
    try {
      final fileBytes = await file.readAsBytes();

      dio.MultipartFile fileConverter = dio.MultipartFile.fromBytes(
        fileBytes,
        filename: file.name,
        contentType: dio.DioMediaType('application', 'pdf'),
      );

      final data = {
        'file': fileConverter,
        'upload_preset': '${uploadPreset}_quotations',
        'api_key': apiKey,
        if (additionalParams != null) ...additionalParams,
      };

      final response = await _dioClient.post(
        '/${CloudinaryResourceType.image.value}/upload',
        formDataIsEnabled: true,
        body: data,
      );

      log(response.toString(), name: 'Cloudinary upload Unsigned PDF Web');
      CloudinaryResponse cloudinaryRes = CloudinaryResponse.fromJson(response.data);

      return cloudinaryRes;
    } catch (e) {
      log('Upload error: $e', name: 'Cloudinary Upload Error');
      throw Exception('Unsigned PDF upload failed: $e');
    }
  }
}

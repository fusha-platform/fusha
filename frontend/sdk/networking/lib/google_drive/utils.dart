import 'dart:developer';
import 'package:googleapis_auth/auth_io.dart' as auth;
import 'package:networking/google_drive/models/google_drive_config.dart';
import 'enums/google_drive_file_type.dart';

class GoogleDriveUtils {
  /// create service account credentials from the embedded JSON
  static auth.ServiceAccountCredentials createServiceAccountCredentials({
    required GoogleDriveConfig config,
  }) {
    try {
      final serviceAccountMap = config.toJson();
      return auth.ServiceAccountCredentials.fromJson(serviceAccountMap);
    } catch (e) {
      log('Failed to create service account credentials: $e', name: 'GoogleDriveUtils');
      rethrow;
    }
  }

  /// get MIME type from file extension using enum
  static String getMimeTypeFromFileName(String fileName) {
    return GoogleDriveFileType.fromFileName(fileName).mimeType;
  }

  /// Generate public download URL for a Google Drive file
  static String getPublicDownloadUrl(String fileId) {
    return 'https://drive.google.com/uc?id=$fileId&export=download';
  }

  /// Generate public view URL for a Google Drive file
  static String getPublicViewUrl(String fileId) {
    return 'https://drive.google.com/file/d/$fileId/view';
  }
}

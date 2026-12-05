import 'dart:developer';
import 'dart:typed_data';
import 'package:flutter/foundation.dart';
import 'package:networking/google_drive/models/google_drive_config.dart';
import 'package:picasso/exports.dart';
import 'package:googleapis/drive/v3.dart' as drive;
import 'package:googleapis_auth/auth_io.dart' as auth;

import '../../google_drive/models/google_drive_response.dart';
import '../../google_drive/utils.dart';

class GoogleDriveService {
  drive.DriveApi? _driveApi;
  auth.AuthClient? _authClient;

  final GoogleDriveConfig config;

  static const List<String> _scopes = [drive.DriveApi.driveScope];
  final String? _defaultFolderId;

  GoogleDriveService({
    required this.config,
    String? defaultFolderId,
  }) : _defaultFolderId = defaultFolderId {
    // Auto initialize at construction
    _initializeDriveApi();
  }

  /// Private internal initializer
  Future<void> _initializeDriveApi() async {
    if (_driveApi != null) return;

    try {
      final credentials = GoogleDriveUtils.createServiceAccountCredentials(
        config: config,
      );

      _authClient = await auth.clientViaServiceAccount(
        credentials,
        _scopes,
      );

      _driveApi = drive.DriveApi(_authClient!);
      log('Google Drive initialized');
    } catch (e) {
      log('Initialization failed: $e');
      throw Exception('Google Drive initialization failed: $e');
    }
  }

  /// Public method to ensure initialization is complete
  /// Call this after construction if you need to wait for initialization
  Future<void> initialize() async {
    await _initializeDriveApi();
  }

  void _ensureInitialized() {
    if (_driveApi == null) {
      throw Exception("GoogleDriveService not initialized.");
    }
  }

  // ---------------------------------------------------------------------
  // Upload File
  // ---------------------------------------------------------------------

  Future<GoogleDriveResponse> uploadFile({
    required XFile file,
    String? fileName,
    String? mimeType,
  }) async {
    _ensureInitialized();

    try {
      final realFileName = fileName ?? file.name;
      final realMimeType = mimeType ?? GoogleDriveUtils.getMimeTypeFromFileName(realFileName);
      final fileBytes = await file.readAsBytes();

      final driveFile = drive.File()
        ..name = realFileName
        ..mimeType = realMimeType
        ..parents = [_defaultFolderId ?? config.folderId!];

      final media = drive.Media(
        Stream.fromIterable([fileBytes]),
        fileBytes.length,
        contentType: realMimeType,
      );

      log('Uploading file: $realFileName to folder: ${_defaultFolderId ?? config.folderId!}');

      final uploadedFile = await _driveApi!.files.create(
        driveFile,
        uploadMedia: media,
        supportsAllDrives: true,
        $fields: 'id,name,mimeType,webViewLink,webContentLink,size,createdTime',
      );

      await _makeFilePublic(uploadedFile.id!);

      return GoogleDriveResponse.fromDriveFile(uploadedFile, isPublic: true);
    } catch (e) {
      log('File upload failed: $e');
      throw Exception('File upload failed: $e');
    }
  }

  // ---------------------------------------------------------------------
  // Upload File with spesific FolderId
  // ---------------------------------------------------------------------

  Future<GoogleDriveResponse> uploadFileWithFolderId({
    required XFile file,
    String? fileName,
    String? mimeType,
    required String folderId,
  }) async {
    _ensureInitialized();

    try {
      final realFileName = fileName ?? file.name;
      final realMimeType = mimeType ?? GoogleDriveUtils.getMimeTypeFromFileName(realFileName);
      final fileBytes = await file.readAsBytes();

      final driveFile = drive.File()
        ..name = realFileName
        ..mimeType = realMimeType
        ..parents = [folderId];

      final media = drive.Media(
        Stream.fromIterable([fileBytes]),
        fileBytes.length,
        contentType: realMimeType,
      );

      log('Uploading file: $realFileName to folder: $folderId');

      final uploadedFile = await _driveApi!.files.create(
        driveFile,
        uploadMedia: media,
        supportsAllDrives: true,
        $fields: 'id,name,mimeType,webViewLink,webContentLink,size,createdTime',
      );

      await _makeFilePublic(uploadedFile.id!);

      return GoogleDriveResponse.fromDriveFile(uploadedFile, isPublic: true);
    } catch (e) {
      log('File upload failed: $e');
      throw Exception('File upload failed: $e');
    }
  }

  // ---------------------------------------------------------------------
  // Upload Buffer
  // ---------------------------------------------------------------------

  Future<GoogleDriveResponse> uploadBuffer({
    required Uint8List buffer,
    required String fileName,
    String? mimeType,
    String? folderId,
  }) async {
    _ensureInitialized();

    try {
      final realMimeType = mimeType ?? GoogleDriveUtils.getMimeTypeFromFileName(fileName);
      final realFolder = folderId ?? _defaultFolderId;

      final driveFile = drive.File()
        ..name = fileName
        ..mimeType = realMimeType;

      if (realFolder != null) {
        driveFile.parents = [realFolder];
      }

      final media = drive.Media(
        Stream.fromIterable([buffer]),
        buffer.length,
        contentType: realMimeType,
      );

      final uploadedFile = await _driveApi!.files.create(
        driveFile,
        uploadMedia: media,
        supportsAllDrives: true,
        $fields: 'id,name,mimeType,webViewLink,webContentLink,size,createdTime',
      );

      await _makeFilePublic(uploadedFile.id!);

      return GoogleDriveResponse.fromDriveFile(uploadedFile, isPublic: true);
    } catch (e) {
      log('Buffer upload failed: $e');
      throw Exception('Buffer upload failed: $e');
    }
  }

  // ---------------------------------------------------------------------
  // Delete
  // ---------------------------------------------------------------------

  Future<bool> deleteFile({required String fileId}) async {
    _ensureInitialized();

    try {
      await _driveApi!.files.delete(fileId, supportsAllDrives: true);
      return true;
    } catch (e) {
      log('File deletion failed: $e');
      return false;
    }
  }

  // ---------------------------------------------------------------------
  // Get File Info
  // ---------------------------------------------------------------------

  Future<GoogleDriveResponse?> getFileInfo({required String fileId}) async {
    _ensureInitialized();

    try {
      final file = await _driveApi!.files.get(
        fileId,
        supportsAllDrives: true,
        $fields: 'id,name,mimeType,webViewLink,webContentLink,size,createdTime',
      ) as drive.File;

      return GoogleDriveResponse.fromDriveFile(file);
    } catch (e) {
      log('Get file info failed: $e');
      return null;
    }
  }

  // ---------------------------------------------------------------------
  // Make File Public
  // ---------------------------------------------------------------------

  Future<void> _makeFilePublic(String fileId) async {
    try {
      final permission = drive.Permission()
        ..type = 'anyone'
        ..role = 'reader';

      await _driveApi!.permissions.create(
        permission,
        fileId,
        supportsAllDrives: true,
      );
    } catch (e) {
      log('Failed to make file public: $e');
    }
  }

  // ---------------------------------------------------------------------
  // Dispose
  // ---------------------------------------------------------------------

  void dispose() {
    _authClient?.close();
  }
}

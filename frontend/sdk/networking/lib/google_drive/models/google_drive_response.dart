import 'package:nerd/nerd.dart';
import 'package:networking/google_drive/enums/google_drive_file_type.dart';

class GoogleDriveResponse extends Equatable {
  final String? id;
  final String? name;
  final GoogleDriveFileType? mimeType;
  final int? size;
  final String? downloadUrl;
  final String? viewUrl;
  final DateTime? createdTime;
  final DateTime? modifiedTime;
  final List<String>? parents;
  final bool isPublic;

  const GoogleDriveResponse({
    this.id,
    this.name,
    this.mimeType,
    this.size,
    this.downloadUrl,
    this.viewUrl,
    this.createdTime,
    this.modifiedTime,
    this.parents,
    this.isPublic = false,
  });

  factory GoogleDriveResponse.fromDriveFile(
    dynamic driveFile, {
    bool isPublic = false,
  }) {
    final id = driveFile.id as String?;
    final name = driveFile.name as String?;
    final size = driveFile.size != null ? int.tryParse(driveFile.size.toString()) : null;

    return GoogleDriveResponse(
      id: id,
      name: name,
      mimeType: GoogleDriveFileType.fromExtension(driveFile.mimeType as String),
      size: size,
      downloadUrl: driveFile.webContentLink as String,
      viewUrl: driveFile.webViewLink as String,
      createdTime: driveFile.createdTime != null ? DateTime.tryParse(driveFile.createdTime.toString()) : null,
      isPublic: isPublic,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'mimeType': mimeType,
      'size': size,
      'downloadUrl': downloadUrl,
      'viewUrl': viewUrl,
      'createdTime': createdTime?.toIso8601String(),
      'isPublic': isPublic,
    };
  }

  @override
  List<Object?> get props => [
        id,
        name,
        mimeType,
        size,
        downloadUrl,
        viewUrl,
        createdTime,
        isPublic,
      ];

  GoogleDriveResponse copyWith({
    String? id,
    String? name,
    GoogleDriveFileType? mimeType,
    int? size,
    String? downloadUrl,
    String? viewUrl,
    DateTime? createdTime,
    bool? isPublic,
  }) {
    return GoogleDriveResponse(
      id: id ?? this.id,
      name: name ?? this.name,
      mimeType: mimeType ?? this.mimeType,
      size: size ?? this.size,
      downloadUrl: downloadUrl ?? this.downloadUrl,
      viewUrl: viewUrl ?? this.viewUrl,
      createdTime: createdTime ?? this.createdTime,
      isPublic: isPublic ?? this.isPublic,
    );
  }
}

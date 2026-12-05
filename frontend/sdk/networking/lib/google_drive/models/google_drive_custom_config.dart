import 'package:nerd/nerd.dart';

import 'google_drive_config.dart';

class GoogleDriveCustomConfig extends Equatable {
  final GoogleDriveFoldersIds? foldersIds;
  final GoogleDriveConfig? config;

  const GoogleDriveCustomConfig({
    this.foldersIds,
    this.config,
  });

  factory GoogleDriveCustomConfig.fromJson(Map<String, dynamic> json) => GoogleDriveCustomConfig(
        foldersIds: json['foldersIds'] != null ? GoogleDriveFoldersIds.fromJson(json['foldersIds']) : null,
        config: json['serviceAccount'] != null ? GoogleDriveConfig.fromJson(json['serviceAccount']) : null,
      );

  Map<String, dynamic> toJson() {
    return {
      'foldersIds': foldersIds?.toJson(),
      'serviceAccount': config?.toJson(),
    };
  }

  @override
  List<Object?> get props => [
        foldersIds,
        config,
      ];

  GoogleDriveCustomConfig copyWith({
    GoogleDriveFoldersIds? foldersIds,
    GoogleDriveConfig? config,
  }) {
    return GoogleDriveCustomConfig(
      foldersIds: foldersIds ?? this.foldersIds,
      config: config ?? this.config,
    );
  }
}

class GoogleDriveFoldersIds extends Equatable {
  final String? asset;
  final String? issue;
  final String? quotationContract;
  final String? report;
  final String? signature;
  final String? techPOW;

  const GoogleDriveFoldersIds({
    this.asset,
    this.issue,
    this.quotationContract,
    this.report,
    this.signature,
    this.techPOW,
  });

  factory GoogleDriveFoldersIds.fromJson(Map<String, dynamic> json) => GoogleDriveFoldersIds(
        asset: json['asset'],
        issue: json['issue'],
        quotationContract: json['quotationContract'],
        report: json['report'],
        signature: json['signature'],
        techPOW: json['techPOW'],
      );

  Map<String, dynamic> toJson() {
    return {
      'asset': asset,
      'issue': issue,
      'quotationContract': quotationContract,
      'report': report,
      'signature': signature,
      'techPOW': techPOW,
    };
  }

  @override
  List<Object?> get props => [
        asset,
        issue,
        quotationContract,
        report,
        signature,
        techPOW,
      ];

  GoogleDriveFoldersIds copyWith({
    String? asset,
    String? issue,
    String? quotationContract,
    String? report,
    String? signature,
    String? techPOW,
  }) {
    return GoogleDriveFoldersIds(
      asset: asset ?? this.asset,
      issue: issue ?? this.issue,
      quotationContract: quotationContract ?? this.quotationContract,
      report: report ?? this.report,
      signature: signature ?? this.signature,
      techPOW: techPOW ?? this.techPOW,
    );
  }
}

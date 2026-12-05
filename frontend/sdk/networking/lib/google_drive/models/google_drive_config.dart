import 'package:nerd/nerd.dart';

class GoogleDriveConfig extends Equatable {
  final String? type;
  final String? projectId;
  final String? privateKeyId;
  final String? privateKey;
  final String? clientEmail;
  final String? clientId;
  final String? authURI;
  final String? tokenURI;
  final String? authPoviderURl;
  final String? clientCertURl;
  final String? uniDomain;
  final String? folderId;

  const GoogleDriveConfig({
    this.type,
    this.projectId,
    this.privateKeyId,
    this.privateKey,
    this.clientEmail,
    this.clientId,
    this.authURI,
    this.tokenURI,
    this.authPoviderURl,
    this.clientCertURl,
    this.uniDomain,
    this.folderId,
  });

  factory GoogleDriveConfig.fromJson(Map<String, dynamic> json) => GoogleDriveConfig(
        type: json['type'],
        projectId: json['project_id'],
        privateKeyId: json['private_key_id'],
        privateKey: json['private_key'],
        clientEmail: json['client_email'],
        clientId: json['client_id'],
        authURI: json['auth_uri'],
        tokenURI: json['token_uri'],
        authPoviderURl: json['auth_provider_x509_cert_url'],
        clientCertURl: json['client_x509_cert_url'],
        uniDomain: json['universe_domain'],
        folderId: json['folderId'],
      );

  Map<String, dynamic> toJson() {
    return {
      'type': type,
      'project_id': projectId,
      'private_key_id': privateKeyId,
      'private_key': privateKey,
      'client_email': clientEmail,
      'client_id': clientId,
      'auth_uri': authURI,
      'token_uri': tokenURI,
      'auth_provider_x509_cert_url': authPoviderURl,
      'client_x509_cert_url': clientCertURl,
      'universe_domain': uniDomain,
      'folderId': folderId,
    };
  }

  @override
  List<Object?> get props => [
        type,
        projectId,
        privateKeyId,
        privateKey,
        clientEmail,
        clientId,
        authURI,
        tokenURI,
        authPoviderURl,
        clientCertURl,
        uniDomain,
        folderId,
      ];

  GoogleDriveConfig copyWith({
    String? type,
    String? projectId,
    String? privateKeyId,
    String? privateKey,
    String? clientEmail,
    String? clientId,
    String? authURI,
    String? tokenURI,
    String? authPoviderURl,
    String? clientCertURl,
    String? uniDomain,
    String? folderId,
  }) {
    return GoogleDriveConfig(
      type: type ?? this.type,
      projectId: projectId ?? this.projectId,
      privateKeyId: privateKeyId ?? this.privateKeyId,
      privateKey: privateKey ?? this.privateKey,
      clientEmail: clientEmail ?? this.clientEmail,
      clientId: clientId ?? this.clientId,
      authURI: authURI ?? this.authURI,
      tokenURI: tokenURI ?? this.tokenURI,
      authPoviderURl: authPoviderURl ?? this.authPoviderURl,
      clientCertURl: clientCertURl ?? this.clientCertURl,
      uniDomain: uniDomain ?? this.uniDomain,
      folderId: folderId ?? this.folderId,
    );
  }
}

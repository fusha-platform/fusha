import 'package:nerd/nerd.dart';

import '../enums/cloudinary_resource_type.dart';
import '../enums/coudinary_delivery_type.dart';

class CloudinaryResponse extends Equatable {
  final String? publicId;
  final String? assetId;
  final String? secureUrl; // the uploaded file (if any) (https)
  final String? url; // the uploaded file (if any) (http)
  final String? version;
  final CloudinaryDeliveryType? type;
  final CloudinaryResourceType? resourceType;
  final String? createdAt;
  final String? displayName;
  final String? signature;

  const CloudinaryResponse({
    this.publicId,
    this.assetId,
    this.secureUrl,
    this.url,
    this.version,
    this.type,
    this.resourceType,
    this.createdAt,
    this.displayName,
    this.signature,
  });

  factory CloudinaryResponse.fromJson(Map<String, dynamic> json) => CloudinaryResponse(
        publicId: json['public_id'],
        assetId: json['asset_id'],
        secureUrl: json['secure_url'],
        url: json['url'],
        version: json['version_id'],
        type: (json['type'] as String?).toCloudinaryDeliveryType(),
        resourceType: (json['type'] as String?).toCloudinaryResourceType(),
        createdAt: json['created_at'],
        displayName: json['display_name'],
        signature: json['signature'],
      );

  Map<String, dynamic> toJson() {
    final Map<String, dynamic> data = <String, dynamic>{};
    data['public_id'] = publicId;
    data['asset_id'] = assetId;
    data['secure_url'] = secureUrl;
    data['url'] = url;
    data['version_id'] = version;
    data['type'] = type?.name;
    data['resource_type'] = resourceType?.name;
    data['created_at'] = createdAt;
    data['display_name'] = displayName;
    data['signature'] = signature;
    return data;
  }

  @override
  List<Object?> get props => [
        publicId,
        assetId,
        secureUrl,
        url,
        version,
        type,
        resourceType,
        createdAt,
        displayName,
        signature,
      ];

  CloudinaryResponse copyWith({
    String? publicId,
    String? assetId,
    String? secureUrl,
    String? url,
    String? version,
    CloudinaryDeliveryType? type,
    CloudinaryResourceType? resourceType,
    String? createdAt,
    String? displayName,
    String? signature,
  }) {
    return CloudinaryResponse(
      publicId: publicId ?? this.publicId,
      assetId: assetId ?? this.assetId,
      secureUrl: secureUrl ?? this.secureUrl,
      url: url ?? this.url,
      version: version ?? this.version,
      type: type ?? this.type,
      resourceType: resourceType ?? this.resourceType,
      createdAt: createdAt ?? this.createdAt,
      displayName: displayName ?? this.displayName,
      signature: signature ?? this.signature,
    );
  }
}

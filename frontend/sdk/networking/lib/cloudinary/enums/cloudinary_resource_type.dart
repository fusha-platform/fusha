enum CloudinaryResourceType {
  image('image'),

  raw('raw'),

  video('video'),

  pdf('pdf'),

  auto('auto');

  const CloudinaryResourceType(this.value);

  final String value;
}

extension StringX on String? {
  CloudinaryResourceType? toCloudinaryResourceType() {
    switch (this?.toLowerCase()) {
      case 'image':
        return CloudinaryResourceType.image;
      case 'raw':
        return CloudinaryResourceType.raw;
      case 'video':
        return CloudinaryResourceType.video;
      case 'pdf':
        return CloudinaryResourceType.pdf;
      case 'auto':
        return CloudinaryResourceType.auto;
      default:
        return CloudinaryResourceType.auto;
    }
  }
}

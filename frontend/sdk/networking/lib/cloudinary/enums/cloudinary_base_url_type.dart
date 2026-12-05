enum CloudinaryBaseUrlType {
  eu('https://api-eu.cloudinary.com/v1_1/'), // Europe

  ap('https://api-ap.cloudinary.com/v1_1/'), // Asia Pacific

  def('https://api.cloudinary.com/v1_1/'); // default

  const CloudinaryBaseUrlType(this.value);
  final String value;
}

extension StringX on String? {
  CloudinaryBaseUrlType toCloudinaryBaseUrlType() {
    switch (this?.toLowerCase()) {
      case 'eu':
        return CloudinaryBaseUrlType.eu;
      case 'ap':
        return CloudinaryBaseUrlType.ap;
      default:
        return CloudinaryBaseUrlType.def;
    }
  }
}

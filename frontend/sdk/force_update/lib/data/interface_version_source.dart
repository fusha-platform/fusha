abstract class InterfaceVersionSource {
  bool? enableForceUpdate();

  String? minVersion();

  String? maxVersion();

  int? minBuildNumber();

  int? maxBuildNumber();
}

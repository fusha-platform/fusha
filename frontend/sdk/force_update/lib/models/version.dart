class Version {
  final String version;
  final int? revision;

  Version(this.version, this.revision);

  int major() {
    return int.parse(version.split('.')[0]);
  }

  int minor() {
    return int.parse(version.split('.')[1]);
  }

  int build() {
    return int.parse(version.split('.')[2]);
  }

  int compareTo(Version other) {
    int result = major().compareTo(other.major());
    if (result != 0) return result;

    result = minor().compareTo(other.minor());
    if (result != 0) return result;

    result = build().compareTo(other.build());
    if (result != 0) return result;

    if (revision != null && other.revision != null) {
      return revision!.compareTo(other.revision!);
    } else if (revision != null) {
      // Current version has revision, other doesn’t → consider it greater
      return 1;
    } else if (other.revision != null) {
      // Other version has revision, current doesn’t → consider it smaller
      return -1;
    }

    return 0;
  }

  bool isOlderThan(Version other) {
    return compareTo(other) < 0;
  }

  bool isEqualVersion(Version other) {
    return major() == other.major() && minor() == other.minor() && build() == other.build();
  }

  bool isEqual(Version other) {
    return isEqualVersion(other) && (revision ?? 0) == (other.revision ?? 0);
  }
}

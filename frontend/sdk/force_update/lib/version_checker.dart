import 'data/interface_version_source.dart';
import 'models/update_result.dart';
import 'models/version.dart';

class VersionChecker {
  final InterfaceVersionSource versionSource;

  VersionChecker(this.versionSource);

  Future<UpdateResult> checkShouldUpdate(String version, int revision) async {
    final enableForceUpdate = versionSource.enableForceUpdate() ?? false;
    if (!enableForceUpdate) return UpdateResult.noUpdate;

    final currentVersion = Version(version, revision);

    // Min threshold → force update (user MUST update)
    if (_isOlderThan(currentVersion, versionSource.minVersion(), versionSource.minBuildNumber())) {
      return UpdateResult.forceUpdate;
    }

    // Max threshold → soft update (user CAN dismiss)
    if (_isOlderThan(currentVersion, versionSource.maxVersion(), versionSource.maxBuildNumber())) {
      return UpdateResult.update;
    }

    return UpdateResult.noUpdate;
  }

  bool _isOlderThan(Version current, String? targetVersion, int? targetBuild) {
    if (targetVersion == null && targetBuild == null) return false;

    if (targetVersion != null) {
      final target = Version(targetVersion, targetBuild);
      return current.isOlderThan(target);
    }

    // Only build number specified — compare revisions directly
    if (targetBuild != null && current.revision != null) {
      return current.revision! < targetBuild;
    }

    return false;
  }
}

import 'package:firebase_cluster/exports.dart';
import 'package:force_update/data/interface_version_source.dart';

import 'package:firebase_cluster/consts/fields_names.dart';

// Note: for handle multiple domians, apps
// use '${sl<Config>().appName}_${FieldsNames.enableForceUpdate}' or sl<Config>().domain
// since we have only 1 app we can use ${FieldsNames.enableForceUpdate}
class FireBaseVersionSource implements InterfaceVersionSource {
  final FirebaseRemoteConfig remoteConfig;

  FireBaseVersionSource(this.remoteConfig);

  @override
  bool? enableForceUpdate() {
    return remoteConfig.getBool(FieldsNames.enableForceUpdate);
  }

  @override
  String? minVersion() {
    return remoteConfig.getString(FieldsNames.minVersion);
  }

  @override
  String? maxVersion() {
    return remoteConfig.getString(FieldsNames.maxVersion);
  }

  @override
  int? minBuildNumber() {
    return remoteConfig.getInt(FieldsNames.minBuildNumber);
  }

  @override
  int? maxBuildNumber() {
    return remoteConfig.getInt(FieldsNames.maxBuildNumber);
  }
}

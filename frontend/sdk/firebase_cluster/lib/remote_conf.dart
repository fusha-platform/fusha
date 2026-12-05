import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_remote_config/firebase_remote_config.dart';
import 'package:needle/needle.dart';
import 'package:picasso/models/config.dart';

import 'consts/fields_names.dart';

class FirebaseConf {
  bool isInitialized = false;

  late FirebaseRemoteConfig remoteConfig;

  Future<void> init() async {
    if (!isInitialized) {
      await Firebase.initializeApp().then((value) => isInitialized = true);

      remoteConfig = FirebaseRemoteConfig.instance;

      FirebaseRemoteConfig.instance.setConfigSettings(RemoteConfigSettings(
        fetchTimeout: const Duration(minutes: 1),
        minimumFetchInterval: const Duration(minutes: 1),
      ));

      await FirebaseRemoteConfig.instance.fetchAndActivate();

      await setDefaultValues();
    }
  }

  Future<void> setDefaultValues() async {
    return remoteConfig.setDefaults(
      const {
        FieldsNames.enableForceUpdate: false,
        // Default radius (in km) for the "Nearby Me" filter when Remote
        // Config provides no value or the fetched value is invalid.
        FieldsNames.nearByRadius: 100.0,
      },
    );
  }

  Future<FirebaseRemoteConfig> getRemoteConfig() async {
    if (!isInitialized) {
      await init();
    }

    return remoteConfig;
  }
}

/// Reads Remote Config values that are split per build flavor.
///
/// Each environment (dev / stg / prod) keeps its own separated keys in Firebase
/// Remote Config, suffixed with the flavor name — e.g. the logical key
/// `client_id` resolves to `client_id_dev` or `client_id_prod`. Call sites pass
/// the plain [FieldsNames] key and the correct flavored value is selected here,
/// based on the active [Config.environment].
extension FlavoredRemoteConfig on FirebaseRemoteConfig {
  /// Returns the current flavor suffix (`dev` / `stg` / `prod`), defaulting to
  /// `dev` when no [Config] is registered.
  String get _flavorSuffix => GetIt.instance<Config>().environment?.value ?? Environment.dev.value;

  /// Reads [key] suffixed with the active flavor, e.g. `client_id_prod`.
  String getFlavoredString(String key) => getString('${key}_$_flavorSuffix');
}

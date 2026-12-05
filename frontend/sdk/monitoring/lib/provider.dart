import 'dart:developer';

import 'package:firebase_cluster/exports.dart';
import 'package:material_ui/material_ui.dart';
import 'package:mixpanel_flutter/mixpanel_flutter.dart';
import 'package:picasso/exports.dart';

import 'interface_monitoring_provider.dart';
import 'providers/firebase_analytics_provider.dart';
import 'providers/mixpanel_analytics_provider.dart';

enum MonitoringProvider {
  firebase,
  mixPanel,
}

extension MonitoringProviderInit on MonitoringProvider {
  Future<InterfaceMonitoringProvider?> init({required Map<String, dynamic> config}) async {
    switch (this) {
      case MonitoringProvider.firebase:
        WidgetsFlutterBinding.ensureInitialized();
        await Firebase.initializeApp();
        return FirebaseAnalyticsProvider();
      case MonitoringProvider.mixPanel:
        WidgetsFlutterBinding.ensureInitialized();
        String? token = config['mixpanel_token'];
        if (token == null) {
          log('The provided Mixpanel token was null', name: 'mixpanel_fail');
          return null;
        }
        Mixpanel mixpanel = await Mixpanel.init(
          token,
          optOutTrackingDefault: false,
          trackAutomaticEvents: true,
        );

        try {
          final packageInfo = await PackageInfo.fromPlatform();
          final version = '${packageInfo.version}+${packageInfo.buildNumber}';

          mixpanel.registerSuperProperties({
            '\$app_version_string': version,
          });

          mixpanel.getPeople().set(
                '\$app_version_string',
                version,
              );
        } catch (e) {
          log(e.toString(), name: 'mixpanel_fail_update_version');
        }

        return MixPanelAnalyticsProvider(mixpanel);
    }
  }
}

import 'package:mixpanel_flutter/mixpanel_flutter.dart';
import 'package:monitoring/models/base_event.dart';

import '../interface_monitoring_provider.dart';

class MixPanelAnalyticsProvider implements InterfaceMonitoringProvider {
  final Mixpanel mixpanel;

  MixPanelAnalyticsProvider(this.mixpanel);

  @override
  void sendEvent(BaseEvent event) {
    mixpanel.track(event.eventName, properties: event.eventParams);
  }

  @override
  void setUserId(String identifier) {
    mixpanel.identify(identifier);
    mixpanel.getPeople().set('\$distinct_id', identifier);
  }

  @override
  void setUserProperty(Map<String, dynamic> data) {
    data.forEach((key, value) {
      dynamic to = value;

      if (to == null || (to is String && to.isEmpty)) {
        to = 'N/A';
      }

      mixpanel.getPeople().set('\$$key', to);
    });
  }
}

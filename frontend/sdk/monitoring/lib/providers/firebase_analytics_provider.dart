import 'package:firebase_cluster/exports.dart';
import 'package:monitoring/models/base_event.dart';

import '../interface_monitoring_provider.dart';

class FirebaseAnalyticsProvider implements InterfaceMonitoringProvider {
  final FirebaseAnalytics _analytics = FirebaseAnalytics.instance;

  FirebaseAnalytics get analytics {
    return _analytics;
  }

  @override
  void sendEvent(BaseEvent event) {
    // logEvent isn't awaited by callers (Tracker.track is fire-and-forget),
    // so any rejected Future here becomes an uncaught zone error that
    // crashes the app. Native Firebase Analytics also only accepts
    // String/num/bool parameter values — event params sourced from raw API
    // payloads (e.g. APITracker forwarding a response body) can contain
    // Lists/Maps that the platform channel throws on, so sanitize first and
    // still guard the call itself.
    _analytics.logEvent(name: event.eventName, parameters: _sanitize(event.eventParams)).catchError((_) {});
  }

  Map<String, Object>? _sanitize(Map<String, Object>? params) {
    if (params == null) return null;
    return params.map((key, value) {
      if (value is String || value is num || value is bool) return MapEntry(key, value);
      return MapEntry(key, value.toString());
    });
  }

  @override
  void setUserId(String identifier) {
    _analytics.setUserId(id: identifier);
  }

  @override
  void setUserProperty(Map<String, dynamic> data) {
    data.forEach((key, value) {
      _analytics.setUserProperty(name: key, value: value);
    });
  }
}

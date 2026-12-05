import 'package:monitoring/interface_tracking.dart';
import 'package:monitoring/provider.dart';

/// Configuration for the SDK [Tracker](package:monitoring/tracker.dart).
///
/// No analytics provider is approved yet (Firebase is limited to FCM), so the tracker
/// drops every event until one is.
final class FushaTracking implements InterfaceTracking {
  const FushaTracking();

  @override
  List<MonitoringProvider> getProviders() => const [];

  @override
  Map<String, dynamic> getConfig() => const {};
}

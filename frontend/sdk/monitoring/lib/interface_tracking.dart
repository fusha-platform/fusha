import 'provider.dart';

abstract class InterfaceTracking {
  List<MonitoringProvider> getProviders();
  Map<String, dynamic> getConfig();
}

import 'package:monitoring/provider.dart';

class BaseEvent {
  late String _name;
  late Map<String, Object>? _params;

  List<MonitoringProvider>? monitoringProvider;

  BaseEvent({
    required String name,
    Map<String, dynamic>? params,
    this.monitoringProvider,
  }) {
    _name = name;
    _params = {
      'timestamp': DateTime.now().toString(),
    };

    params?.forEach((key, value) {
      _params?[key] = value ?? 'N/A';
    });
  }

  String get eventName => _name;

  Map<String, Object>? get eventParams => _params;

  @override
  String toString() {
    return 'name: $_name, params: ${_params.toString()}';
  }
}

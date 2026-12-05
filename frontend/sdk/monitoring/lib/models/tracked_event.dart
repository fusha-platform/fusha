import 'package:monitoring/models/base_event.dart';

import '../events_names.dart';
import '../events_params.dart';

class SendPortError extends BaseEvent {
  SendPortError({
    required String portName,
    required String error,
    required Map<String, dynamic> data,
  }) : super(
          name: EventsNames.sendPortError,
          params: {
            EventsParams.portName: portName,
            EventsParams.error: error,
            EventsParams.data: data,
          },
        );
}

class OpenGoogleMapsTracker extends BaseEvent {
  OpenGoogleMapsTracker({
    required bool success,
    required String? origin,
    required String? destination,
    required bool canLaunchURL,
    required String? url,
    String? error,
    String? stackTrace,
  }) : super(
          name: EventsNames.openGoogleMaps,
          params: {
            EventsParams.success: success,
            EventsParams.originLocation: origin ?? 'N/A',
            EventsParams.destinationLocation: destination ?? 'N/A',
            EventsParams.canLaunchURL: canLaunchURL,
            EventsParams.url: url ?? 'N/A',
            EventsParams.error: error,
            EventsParams.trace: stackTrace,
          },
        );
}

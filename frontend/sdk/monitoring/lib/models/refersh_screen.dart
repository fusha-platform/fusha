import 'base_event.dart';

class RefreshScreenEvent extends BaseEvent {
  final String screenName;

  RefreshScreenEvent({
    required this.screenName,
    super.params,
  }) : super(name: 'refresh_screen');
}

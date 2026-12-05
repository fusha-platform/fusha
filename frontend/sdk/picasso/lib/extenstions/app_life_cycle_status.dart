import 'package:material_ui/material_ui.dart';

extension AppLifecycleStateExtensions on AppLifecycleState? {
  bool get isPaused => this == AppLifecycleState.paused;
  bool get isResumed => this == AppLifecycleState.resumed;
  bool get isInactive => this == AppLifecycleState.inactive;
  bool get isDetached => this == AppLifecycleState.detached;
}

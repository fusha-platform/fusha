import 'dart:async';
import 'dart:developer';

import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:geolocator/geolocator.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:route_navigator/route_navigator.dart';

typedef UserInteraction = bool Function();

extension LocationPermissionX on LocationPermission {
  bool get isPositive => this == LocationPermission.always || this == LocationPermission.whileInUse;
}

class LocationService with ChangeNotifier {
  StreamSubscription<Position>? positionStreamSubscription;

  StreamSubscription<ServiceStatus>? serviceStatusStreamSubscription;

  LocationPermission? locationPermission;

  Function(Position position)? callback;

  final int timeLimitInSeconds;
  final int distanceLimitInMeters;

  LocationService({
    this.timeLimitInSeconds = 15,
    this.distanceLimitInMeters = 5,
  });

  Future<bool> initLocationServices({
    UserInteraction? builder,
    Function(Position position)? callback,
  }) async {
    locationPermission = await checkPermission();

    bool wantsToAcceptPermission = locationPermission?.isPositive ?? false;

    if (!wantsToAcceptPermission) {
      wantsToAcceptPermission = await askForLocationPermission(builder: builder);
    }

    if (wantsToAcceptPermission) {
      this.callback = callback;

      locationPermission = await Geolocator.requestPermission();

      if (sl<RouteNavigator>().isMounted) {
        checkServiceStatus();
      }
    }

    return locationPermission?.isPositive ?? false;
  }

  Future<LocationPermission> checkPermission() async {
    try {
      return await Geolocator.checkPermission();
    } catch (_) {
      return LocationPermission.unableToDetermine;
    }
  }

  Future<bool> askForLocationPermission({required UserInteraction? builder}) async {
    if (!sl<RouteNavigator>().isMounted) return false;

    if (builder == null) {
      return askToEnableGPS();
    }

    return builder();
  }

  Future<bool> askToEnableGPS() async {
    bool result = false;

    await showDialog(
      context: sl<RouteNavigator>().getContext(),
      builder: (_) {
        return AlertDialog(
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  IconButton(
                    onPressed: () => sl<RouteNavigator>().pop(),
                    icon: const Icon(Icons.close),
                  ),
                ],
              ),
              const SizedBox(height: 30),
              const Padding(
                padding: EdgeInsets.symmetric(horizontal: 16),
                child: Text(
                  'Please turn on GPS Service',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 20,
                  ),
                ),
              ),
              const SizedBox(height: 30),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () async {
                await sl<RouteNavigator>().pop();
              },
              child: const Text('Cancel'),
            ),
            TextButton(
              onPressed: () async {
                result = true;

                await sl<RouteNavigator>().pop();

                await checkPermission();
              },
              child: const Text('Accept'),
            ),
          ],
        );
      },
    );

    return result;
  }

  Future<void> checkServiceStatus() async {
    bool isLocationServiceEnabled = await Geolocator.isLocationServiceEnabled();

    if (isLocationServiceEnabled) {
      _executeOnServiceStatus(ServiceStatus.enabled);
    } else {
      _executeOnServiceStatus(ServiceStatus.disabled);
    }

    if (serviceStatusStreamSubscription == null && !kIsWeb) {
      final serviceStatusStream = Geolocator.getServiceStatusStream();
      serviceStatusStreamSubscription = serviceStatusStream.asBroadcastStream().handleError((error) {
        serviceStatusStreamSubscription?.cancel();
        serviceStatusStreamSubscription = null;
      }).listen(_executeOnServiceStatus);
    }
  }

  bool isGPSEnabled = false;

  void _executeOnServiceStatus(ServiceStatus serviceStatus) {
    if (serviceStatus == ServiceStatus.enabled) {
      isGPSEnabled = true;
      notifyListeners();
      _toggleListening();
    } else {
      if (positionStreamSubscription != null) {
        positionStreamSubscription?.cancel();
        positionStreamSubscription = null;
        notifyListeners();
      }
      isGPSEnabled = false;
      notifyListeners();
    }
  }

  Position? currentPosition;
  DateTime? latestPositionFetch;

  void _toggleListening() async {
    if (locationPermission?.isPositive ?? false) {
      Position position = await getCurrentPosition();
      updatePositionList(position);
    }

    if (positionStreamSubscription == null) {
      positionStreamSubscription = Geolocator.getPositionStream().asBroadcastStream().handleError((error) {
        positionStreamSubscription?.cancel();
        positionStreamSubscription = null;
      }).listen((Position position) {
        updatePositionList(position);
      });

      positionStreamSubscription?.pause();
    }

    if (positionStreamSubscription == null) {
      return;
    }

    if (positionStreamSubscription!.isPaused) {
      positionStreamSubscription!.resume();
    } else {
      positionStreamSubscription!.pause();
    }

    notifyListeners();
  }

  Future<void> updatePositionList(Position? position) async {
    log('${position?.longitude}, ${position?.latitude}', name: 'position');

    if (position != null) {
      if (callback != null) {
        callback!(position);
      }
    }
  }

  Future<Position> getCurrentPosition({
    Duration? timeLimit,
    bool forceAndroidLocationManager = false,
  }) async {
    return await Geolocator.getCurrentPosition(
      locationSettings: AndroidSettings(
        timeLimit: timeLimit,
        forceLocationManager: forceAndroidLocationManager,
      ),
    );
  }

  Future<Position?> getLastKnownPosition({
    Duration? timeLimit,
  }) async {
    return await Geolocator.getLastKnownPosition();
  }
}

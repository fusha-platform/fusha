import 'dart:async';

import 'package:flutter_local_notifications/flutter_local_notifications.dart';

class NotificationService {
  final String defaultIcon;
  final void Function(NotificationResponse)? onDidReceiveBackgroundNotificationResponse;
  final void Function(NotificationResponse)? onDidReceiveNotificationResponse;
  final String channelID;
  final String channelName;
  final String? channelDescription;

  final StreamController<ReceivedNotification> didReceiveLocalNotificationStream =
      StreamController<ReceivedNotification>.broadcast();

  NotificationService({
    required this.defaultIcon,
    this.onDidReceiveBackgroundNotificationResponse,
    this.onDidReceiveNotificationResponse,
    required this.channelID,
    required this.channelName,
    this.channelDescription,
  });

  final FlutterLocalNotificationsPlugin flutterLocalNotificationsPlugin = FlutterLocalNotificationsPlugin();

  Future<void> init() async {
    AndroidInitializationSettings initializationSettingsAndroid = AndroidInitializationSettings(
      defaultIcon,
    );

    DarwinInitializationSettings initializationSettingsIOS = const DarwinInitializationSettings(
      requestAlertPermission: true,
      requestBadgePermission: true,
      requestSoundPermission: true,
    );

    InitializationSettings initializationSettings = InitializationSettings(
      android: initializationSettingsAndroid,
      iOS: initializationSettingsIOS,
    );

    await flutterLocalNotificationsPlugin.initialize(
      settings: initializationSettings,
      onDidReceiveBackgroundNotificationResponse: onDidReceiveBackgroundNotificationResponse,
      onDidReceiveNotificationResponse: onDidReceiveNotificationResponse,
    );
  }

  Future<void> showNotificationWithButtonAction({
    required int id,
    required String title,
    required String body,
    String? icon,
    String? payload,
    List<AndroidNotificationAction>? actions,
  }) async {
    AndroidNotificationDetails androidNotificationDetails = AndroidNotificationDetails(
      channelName,
      channelID,
      channelDescription: channelDescription,
      importance: Importance.max,
      priority: Priority.high,
      // icon: '@mipmap/ic_launcher',
      ongoing: true,
      autoCancel: false,
      actions: actions,
    );

    const DarwinNotificationDetails darwinNotificationDetails = DarwinNotificationDetails();

    NotificationDetails notificationDetails = NotificationDetails(
      android: androidNotificationDetails,
      iOS: darwinNotificationDetails,
    );

    await flutterLocalNotificationsPlugin.show(
      id: id,
      title: title,
      body: body,
      notificationDetails: notificationDetails,
      payload: payload,
    );
  }
}

class ReceivedNotification {
  ReceivedNotification({
    required this.id,
    required this.title,
    required this.body,
    required this.payload,
  });

  final int id;
  final String? title;
  final String? body;
  final String? payload;
}

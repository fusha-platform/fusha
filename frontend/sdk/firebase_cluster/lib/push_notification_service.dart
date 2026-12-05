// ignore_for_file: deprecated_member_use

import 'dart:async';

import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import 'consts/fields_names.dart';

/// FCM plus the local display Android needs: there, FCM doesn't show a push while the app is in front.
///
/// Registers no listeners of its own. The app subscribes to [messages], [taps], [openedApp] and
/// [tokenRefreshes], and cancels its subscriptions when it no longer wants them.
class FirebasePushNotification {
  FirebasePushNotification._();

  factory FirebasePushNotification() => _instance;

  static final FirebasePushNotification _instance = FirebasePushNotification._();

  final FlutterLocalNotificationsPlugin _local = FlutterLocalNotificationsPlugin();
  final StreamController<void> _taps = StreamController<void>.broadcast();
  late AndroidNotificationChannel _channel;
  bool _initialized = false;

  // A getter: the singleton may be created before Firebase.initializeApp has run.
  FirebaseMessaging get _messaging => FirebaseMessaging.instance;

  bool get _isAndroid => !kIsWeb && defaultTargetPlatform == TargetPlatform.android;

  Stream<RemoteMessage> get messages => FirebaseMessaging.onMessage;

  /// Taps on a push shown by [showInForeground].
  Stream<void> get taps => _taps.stream;

  /// Taps on a push the system showed while the app was in the background.
  Stream<RemoteMessage> get openedApp => FirebaseMessaging.onMessageOpenedApp;

  Stream<String> get tokenRefreshes => _messaging.onTokenRefresh;

  /// Runs once; later calls do nothing. Asks for no permission, see [requestPermission].
  ///
  /// [channelId] is the Android channel pushes are shown on. An app that names it as FCM's
  /// `default_notification_channel_id` in its manifest gets background pushes on it too.
  Future<void> init({required String channelId}) async {
    if (_initialized) return;

    // The local plugin only serves Android's foreground display. Initializing it on iOS would
    // also prompt for permission at launch unless every Darwin request flag is turned off.
    if (_isAndroid) {
      _channel = AndroidNotificationChannel(
        channelId,
        ChannelConfig.channelName,
        description: ChannelConfig.channelDescription,
        importance: Importance.max,
      );

      await _local.initialize(
        settings: const InitializationSettings(android: AndroidInitializationSettings('@drawable/notification_icon')),
        onDidReceiveNotificationResponse: (_) => _taps.add(null),
      );

      await _local
          .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()
          ?.createNotificationChannel(_channel);
    }

    await _messaging.setForegroundNotificationPresentationOptions(alert: true, badge: true, sound: true);

    _initialized = true;
  }

  /// One prompt for both platforms: on Android 13+ FCM asks for POST_NOTIFICATIONS itself.
  Future<bool> requestPermission() async {
    AuthorizationStatus status = (await _messaging.requestPermission()).authorizationStatus;

    return status == AuthorizationStatus.authorized || status == AuthorizationStatus.provisional;
  }

  /// iOS hands out an FCM token only once APNs has registered, which lags right after the
  /// permission is granted; asking earlier throws.
  Future<String?> getNotificationsToken() async {
    if (defaultTargetPlatform == TargetPlatform.iOS) {
      String? apnsToken = await _messaging.getAPNSToken();

      for (int attempt = 0; apnsToken == null && attempt < 5; attempt++) {
        await Future.delayed(const Duration(milliseconds: 500));
        apnsToken = await _messaging.getAPNSToken();
      }

      if (apnsToken == null) return null;
    }

    return _messaging.getToken();
  }

  /// The push that opened the app from a terminated state. Returned once; later calls get null.
  Future<RemoteMessage?> getInitialMessage() => _messaging.getInitialMessage();

  /// Android only: iOS already shows foreground pushes through the presentation options set in [init].
  Future<void> showInForeground(RemoteMessage message) async {
    RemoteNotification? notification = message.notification;
    if (!_initialized || !_isAndroid || notification == null) return;

    await _local.show(
      id: message.messageId.hashCode,
      title: notification.title,
      body: notification.body,
      notificationDetails: NotificationDetails(
        android: AndroidNotificationDetails(
          _channel.id,
          _channel.name,
          channelDescription: _channel.description,
          importance: Importance.max,
          priority: Priority.max,
        ),
      ),
    );
  }

  Future<void> deleteToken() => _messaging.deleteToken();

  Future<void> dispose() => _taps.close();
}

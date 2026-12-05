/// (because the length of the firebase fields has a limit)
class FieldsNames {
  static const String enableForceUpdate = 'enable_force_update';
  static const String minVersion = 'min_version';
  static const String maxVersion = 'max_version';

  static const String minBuildNumber = 'min_build_number';
  static const String maxBuildNumber = 'max_build_number';

  static const String privacyPolicyUrl = 'privacy_policy_url';

  static const String clientId = 'client_id';
  static const String clientSecret = 'client_secret';
  static const String keyStr = 'key_str';
  static const String ivStr = 'iv_str';
  static const String geminiApiKey = 'gemini_api_key';
  static const String googlePlacesApiKey = 'google_places_api_key';

  /// Radius, in kilometers, used by the "Nearby Me" filter to include
  /// assemblies whose coordinates lie within this distance from the user.
  /// Fallback default applied via [FirebaseConf.setDefaultValues].
  static const String nearByRadius = 'near_by_radius';
  static const String tutorialVideoUrl = 'tutorial_video_url';

  /// JSON release notes for the What's New sheet.
  static const String whatsNew = 'whats_new';
}

class ChannelConfig {
  static const String channelName = 'base_channel';
  static const String channelDescription = 'This channel is used for base notifications.';
}

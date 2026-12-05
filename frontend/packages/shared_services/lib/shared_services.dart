/// Shared cross-feature services for Fusha applications.
library;

// Networking for the Fusha REST API (/api/v1).
export 'src/network/api_client.dart';
export 'src/network/api_config.dart';
export 'src/network/api_failure_mapper.dart';
export 'src/network/api_interceptors.dart';
export 'src/network/problem_details.dart';

// Lets the app's and the SDK's generated localizations share a locale.
export 'src/localization/merged_message_lookup.dart';

// Configuration for the SDK monitoring Tracker.
export 'src/monitoring/fusha_tracking.dart';

// User preferences (non-sensitive).
export 'src/preferences/locale_preference_cubit.dart';
export 'src/preferences/preference_store.dart';
export 'src/preferences/season_cubit.dart';
export 'src/preferences/theme_preference_cubit.dart';

/// Shared cross-feature services for Fusha applications.
library;

// Networking for the Fusha REST API (/api/v1).
export 'src/network/api_client.dart';
export 'src/network/api_config.dart';
export 'src/network/api_failure_mapper.dart';
export 'src/network/api_interceptors.dart';
export 'src/network/problem_details.dart';

// User preferences (non-sensitive).
export 'src/preferences/locale_preference_cubit.dart';
export 'src/preferences/preference_store.dart';
export 'src/preferences/theme_preference_cubit.dart';

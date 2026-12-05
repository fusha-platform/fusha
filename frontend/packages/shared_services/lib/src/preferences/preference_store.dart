import 'package:local_storage/local_storage.dart';

/// Small key-value store for non-sensitive user preferences (theme, locale).
///
/// Never use it for tokens or credentials. Token storage is platform-specific (ADR-0004).
abstract interface class PreferenceStore {
  Future<String?> read(String key);
  Future<void> write(String key, String value);
}

/// Persists preferences on device through the SDK `local_storage` [Storage].
final class SharedPreferencesStore implements PreferenceStore {
  SharedPreferencesStore([Storage? storage]) : _storage = storage ?? Storage();

  final Storage _storage;
  late final Future<void> _ready = _storage.init();

  @override
  Future<String?> read(String key) async {
    await _ready;
    return _storage.getString(key);
  }

  @override
  Future<void> write(String key, String value) async {
    await _ready;
    await _storage.setString(key, value);
  }
}

/// Process-local store for tests and previews.
final class InMemoryPreferenceStore implements PreferenceStore {
  InMemoryPreferenceStore([Map<String, String>? initial])
    : _values = {...?initial};

  final Map<String, String> _values;

  @override
  Future<String?> read(String key) async => _values[key];

  @override
  Future<void> write(String key, String value) async => _values[key] = value;
}

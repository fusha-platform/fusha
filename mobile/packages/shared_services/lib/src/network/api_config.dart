/// Environment-specific configuration for the Fusha REST API.
///
/// The base URL comes from `--dart-define=API_BASE_URL=...`. It never contains secrets.
final class ApiConfig {
  ApiConfig({
    required Uri baseUrl,
    this.connectTimeout = const Duration(seconds: 10),
    this.receiveTimeout = const Duration(seconds: 30),
  }) : baseUrl = _validated(baseUrl);

  /// Reads `API_BASE_URL`, falling back to the local backend from `backend/docker/compose.yaml`.
  factory ApiConfig.fromEnvironment() {
    const value = String.fromEnvironment(
      'API_BASE_URL',
      defaultValue: 'http://localhost:3000',
    );
    return ApiConfig(baseUrl: Uri.parse(value));
  }

  /// Path prefix of the versioned product API (ADR-0001).
  static const String apiPath = '/api/v1';

  final Uri baseUrl;
  final Duration connectTimeout;
  final Duration receiveTimeout;

  /// The base URL of the versioned API, for example `https://host/api/v1`.
  String get apiBaseUrl => '${baseUrl.toString()}$apiPath';

  static Uri _validated(Uri uri) {
    if (!uri.hasScheme || (uri.scheme != 'http' && uri.scheme != 'https')) {
      throw ArgumentError.value(uri, 'baseUrl', 'must be an http(s) URL');
    }
    if (uri.host.isEmpty) {
      throw ArgumentError.value(uri, 'baseUrl', 'must include a host');
    }
    final trimmedPath = uri.path.endsWith('/')
        ? uri.path.substring(0, uri.path.length - 1)
        : uri.path;
    return uri.replace(path: trimmedPath, query: null, fragment: null);
  }
}

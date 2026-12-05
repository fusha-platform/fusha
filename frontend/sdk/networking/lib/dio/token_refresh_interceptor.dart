import 'dart:async';

import 'package:dio/dio.dart';

class TokenRefreshInterceptor extends Interceptor {
  final Future<void> Function() onRefreshToken;
  final Future<String> Function() getNewToken;
  final Future<Response<dynamic>> Function(RequestOptions) retryRequest;
  final bool Function()? isTokenExpired;
  Future<void>? _refreshInFlight;

  TokenRefreshInterceptor({
    required this.onRefreshToken,
    required this.getNewToken,
    required this.retryRequest,
    this.isTokenExpired,
  });

  static const _tokenEndpoints = ['auth/refresh', 'auth/token', 'user/login', 'user/register'];

  static bool _isTokenEndpoint(String path) => _tokenEndpoints.any(path.contains);

  /// Any 401 outside the token endpoints is treated as an expired access token.
  /// Matching on the body instead (`token_not_valid`, `"Given token not valid
  /// for any token type"`) missed the other shapes the API answers with —
  /// `"Authentication credentials were not provided."` among them — and those
  /// requests reached the UI as an error the user had to fix by restarting.
  bool _isTokenExpiredError(DioException err) {
    if (err.response?.statusCode != 401) return false;
    return !_isTokenEndpoint(err.requestOptions.path);
  }

  /// Refreshes before the request leaves, which keeps a long-idle session from
  /// having to fail first. It matters most for multipart bodies: their
  /// [MultipartFile] streams are consumed by the first attempt, so a retry can
  /// only ever be a best-effort rebuild.
  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) async {
    final expired = isTokenExpired;

    if (expired == null || options.extra['_retried'] == true || _isTokenEndpoint(options.path) || !expired()) {
      handler.next(options);
      return;
    }

    try {
      await _refresh();
      options.headers['Authorization'] = 'Bearer ${await getNewToken()}';
    } catch (_) {
      // Send it anyway: the 401 path below is the fallback, so a failed
      // pre-flight refresh is never worse than not having tried.
    }

    handler.next(options);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) async {
    if (err.requestOptions.extra['_retried'] == true || !_isTokenExpiredError(err)) {
      handler.next(err);
      return;
    }

    try {
      await _refresh();
      handler.resolve(await _retry(err.requestOptions));
    } catch (_) {
      handler.next(err);
    }
  }

  Future<void> _refresh() {
    final inFlight = _refreshInFlight;
    if (inFlight != null) return inFlight;

    return _refreshInFlight = onRefreshToken().whenComplete(() => _refreshInFlight = null);
  }

  Future<Response<dynamic>> _retry(RequestOptions options) async {
    final token = await getNewToken();
    final formBody = options.extra['_formBody'];
    final cloned = options.copyWith(
      extra: {...options.extra, '_retried': true},
      data: formBody is Map ? _rebuildFormData(formBody) : options.data,
    );
    cloned.headers['Authorization'] = 'Bearer $token';
    return retryRequest(cloned);
  }

  /// The first attempt consumed the original [MultipartFile] streams, so the
  /// retry must clone each file to get a fresh, re-readable stream. A file
  /// built from a one-shot stream can't be cloned; the resulting [StateError]
  /// propagates to [onError], which surfaces the original failure instead of
  /// silently submitting the form without its files.
  FormData _rebuildFormData(Map body) {
    return FormData.fromMap({
      for (final entry in body.entries)
        entry.key.toString(): entry.value is MultipartFile ? (entry.value as MultipartFile).clone() : entry.value,
    });
  }
}

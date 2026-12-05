import 'dart:math';

import 'package:networking/exports.dart'
    show Interceptor, RequestInterceptorHandler, RequestOptions;

/// Supplies the current access token, or null when there is no session.
///
/// Implemented by the session layer of each application. Token storage stays separate for
/// web and mobile (ADR-0004); this interface never exposes refresh tokens.
abstract interface class AccessTokenProvider {
  Future<String?> currentAccessToken();
}

/// Used until an application has an authentication session.
final class NoAccessTokenProvider implements AccessTokenProvider {
  const NoAccessTokenProvider();

  @override
  Future<String?> currentAccessToken() async => null;
}

/// Returns the BCP 47 tag of the active application locale, for example `ar` or `en`.
typedef LocaleTagProvider = String Function();

/// Adds a fresh `X-Request-Id` to every request for end-to-end correlation.
final class RequestIdInterceptor extends Interceptor {
  RequestIdInterceptor({Random? random}) : _random = random ?? Random.secure();

  final Random _random;

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    options.headers.putIfAbsent('X-Request-Id', _newId);
    handler.next(options);
  }

  String _newId() => List.generate(
    16,
    (_) => _random.nextInt(256).toRadixString(16).padLeft(2, '0'),
  ).join();
}

/// Sends the active application locale as `Accept-Language`.
final class AcceptLanguageInterceptor extends Interceptor {
  AcceptLanguageInterceptor(this._localeTag);

  final LocaleTagProvider _localeTag;

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    options.headers['Accept-Language'] = _localeTag();
    handler.next(options);
  }
}

/// Attaches the Bearer access token when a session exists.
///
/// The server remains authoritative; the token carries no client-trusted permissions.
final class AuthorizationInterceptor extends Interceptor {
  AuthorizationInterceptor(this._tokens);

  final AccessTokenProvider _tokens;

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    final token = await _tokens.currentAccessToken();
    if (token != null && token.isNotEmpty) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }
}

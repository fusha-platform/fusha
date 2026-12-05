import 'package:app_core/app_core.dart';
import 'package:flutter/foundation.dart';
import 'package:networking/exports.dart'
    show APIClient, Headers, Interceptor, Options, RemoteFailure, Response;

import 'api_config.dart';
import 'api_failure_mapper.dart';
import 'api_interceptors.dart';

/// Decodes a successful JSON body into a feature-level value.
typedef JsonDecoder<T> = T Function(Object? json);

/// Fusha REST API (`/api/v1`) access on top of the SDK networking [APIClient].
///
/// The SDK client owns transport, timeouts, retries and error classification. This class
/// adds Fusha's request headers and maps failures to `app_core` through the Problem Details
/// `code`. Every call returns a [Result]; it never throws across the boundary.
final class ApiClient {
  ApiClient({
    required ApiConfig config,
    required LocaleTagProvider localeTag,
    AccessTokenProvider accessTokens = const NoAccessTokenProvider(),
    @visibleForTesting Interceptor? transport,
  }) : _client = APIClient(
         baseURL: config.apiBaseUrl,
         defaultHeader: const {
           Headers.acceptHeader: 'application/json, application/problem+json',
           Headers.contentTypeHeader: Headers.jsonContentType,
         },
       ) {
    for (final interceptor in [
      RequestIdInterceptor(),
      AcceptLanguageInterceptor(localeTag),
      AuthorizationInterceptor(accessTokens),
      ?transport,
    ]) {
      _client.addInterceptor(interceptor: interceptor);
    }
  }

  final APIClient _client;

  Future<Result<T>> get<T>(
    String path, {
    required JsonDecoder<T> decode,
    Map<String, Object?>? queryParameters,
  }) =>
      _send(() => _client.get(path, queryParameters: queryParameters), decode);

  Future<Result<T>> post<T>(
    String path, {
    required JsonDecoder<T> decode,
    Object? body,
    Map<String, String>? headers,
  }) => _send(
    () => _client.post(
      path,
      body: body,
      options: Options(headers: headers),
    ),
    decode,
  );

  Future<Result<void>> delete(String path, {Map<String, String>? headers}) =>
      _send(
        () => _client.delete(path, options: Options(headers: headers)),
        (_) {},
      );

  Future<Result<T>> _send<T>(
    Future<Response<dynamic>> Function() request,
    JsonDecoder<T> decode,
  ) async {
    try {
      final response = await request();
      return Success(decode(response.data));
    } on RemoteFailure catch (failure) {
      return Failed(ApiFailureMapper.fromRemoteFailure(failure));
    } on FormatException catch (exception) {
      return Failed(
        UnknownFailure(
          message: 'Unexpected response format: ${exception.message}',
          code: 'decode_error',
        ),
      );
    } on TypeError {
      return const Failed(
        UnknownFailure(
          message: 'Unexpected response shape.',
          code: 'decode_error',
        ),
      );
    }
  }
}

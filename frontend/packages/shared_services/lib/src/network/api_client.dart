import 'package:app_core/app_core.dart';
import 'package:dio/dio.dart';

import 'api_config.dart';
import 'api_failure_mapper.dart';
import 'api_interceptors.dart';

/// Decodes a successful JSON body into a feature-level value.
typedef JsonDecoder<T> = T Function(Object? json);

/// Thin client for the Fusha REST API (`/api/v1`).
///
/// Responsibilities: transport, headers, timeouts and error mapping. It holds no feature
/// logic. Feature repositories call it and map responses to their own entities. Every call
/// returns a [Result]; it never throws across the boundary.
final class ApiClient {
  ApiClient({
    required ApiConfig config,
    required LocaleTagProvider localeTag,
    AccessTokenProvider accessTokens = const NoAccessTokenProvider(),
    HttpClientAdapter? httpClientAdapter,
  }) : _dio = Dio(
         BaseOptions(
           baseUrl: config.apiBaseUrl,
           connectTimeout: config.connectTimeout,
           receiveTimeout: config.receiveTimeout,
           responseType: ResponseType.json,
           contentType: Headers.jsonContentType,
           headers: const {
             'Accept': 'application/json, application/problem+json',
           },
         ),
       ) {
    if (httpClientAdapter != null) {
      _dio.httpClientAdapter = httpClientAdapter;
    }
    _dio.interceptors.addAll([
      RequestIdInterceptor(),
      AcceptLanguageInterceptor(localeTag),
      AuthorizationInterceptor(accessTokens),
    ]);
  }

  final Dio _dio;

  Future<Result<T>> get<T>(
    String path, {
    required JsonDecoder<T> decode,
    Map<String, Object?>? queryParameters,
  }) => _send(
    () => _dio.get<Object?>(path, queryParameters: queryParameters),
    decode,
  );

  Future<Result<T>> post<T>(
    String path, {
    required JsonDecoder<T> decode,
    Object? body,
    Map<String, String>? headers,
  }) => _send(
    () => _dio.post<Object?>(
      path,
      data: body,
      options: Options(headers: headers),
    ),
    decode,
  );

  Future<Result<void>> delete(String path, {Map<String, String>? headers}) =>
      _send(
        () => _dio.delete<Object?>(path, options: Options(headers: headers)),
        (_) {},
      );

  Future<Result<T>> _send<T>(
    Future<Response<Object?>> Function() request,
    JsonDecoder<T> decode,
  ) async {
    try {
      final response = await request();
      return Success(decode(response.data));
    } on DioException catch (exception) {
      return Failed(ApiFailureMapper.fromDioException(exception));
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

import 'dart:async';
import 'dart:developer';

import 'package:curl_logger_dio_interceptor/curl_logger_dio_interceptor.dart';
import 'package:dio/dio.dart';
import 'package:dio_smart_retry/dio_smart_retry.dart';
import 'package:flutter/foundation.dart';
import 'package:localization/generated/l10n.dart';
import 'package:nerd/nerd.dart';
import 'package:networking/dio/status_code.dart';
import 'package:networking/remote_failure.dart';

class APIClient {
  late Dio _dioClient;

  static const Set<String> _idempotentMethods = {'GET', 'HEAD', 'OPTIONS'};

  static const String _idempotentKey = 'idempotent';

  static const Duration _uploadSendTimeout = Duration(minutes: 2);

  static final _defaultRetryEvaluator = DefaultRetryEvaluator(defaultRetryableStatuses).evaluate;

  /// Retries a request only when repeating it cannot apply a change twice:
  /// any method whose connection was never opened, a read-only method, or a POST
  /// sent with `idempotent: true`.
  @visibleForTesting
  static FutureOr<bool> shouldRetry(DioException error, int attempt) {
    if (error.type == DioExceptionType.connectionTimeout) return true;

    RequestOptions request = error.requestOptions;
    bool isIdempotent = _idempotentMethods.contains(request.method.toUpperCase()) || request.extra[_idempotentKey] == true;
    if (!isIdempotent) return false;

    return _defaultRetryEvaluator(error, attempt);
  }

  APIClient({
    String? baseURL,
    Map<String, String> defaultHeader = const {},
  }) {
    _dioClient = Dio();

    _dioClient.options
      ..responseType = ResponseType.json
      ..headers = defaultHeader
      ..connectTimeout = const Duration(seconds: 15)
      ..sendTimeout = const Duration(seconds: 15)
      ..receiveTimeout = const Duration(seconds: 30);

    if (baseURL != null) {
      _dioClient.options.baseUrl = baseURL;
    }

    if (!kReleaseMode) {
      _dioClient.interceptors.add(CurlLoggerDioInterceptor(printOnSuccess: true));
    }

    _dioClient.interceptors.add(
      RetryInterceptor(
        dio: _dioClient,
        logPrint: log,
        retries: 3,
        retryDelays: const [
          Duration(seconds: 1),
          Duration(seconds: 2),
          Duration(seconds: 4),
        ],
        retryEvaluator: shouldRetry,
      ),
    );
  }

  Failure toFailure(Object? e) {
    if (e is GeneralFailure) {
      return GeneralFailure(messageData: e.messageData);
    }

    return UnknownFailure(messageData: e.runtimeType.toString());
  }

  void addInterceptor({required Interceptor interceptor}) {
    _dioClient.interceptors.add(interceptor);
  }

  Options optionInterceptor({required Options? options, bool formDataIsEnabled = false}) {
    Options optionInterceptor = options ??
        Options(
          extra: {
            'timestamp': DateTime.now(),
          },
        );

    // Ensure extra map exists
    optionInterceptor.extra ??= <String, dynamic>{};
    optionInterceptor.extra!['timestamp'] = DateTime.now();

    if (formDataIsEnabled) {
      optionInterceptor.responseType = ResponseType.json;
      optionInterceptor.contentType = Headers.multipartFormDataContentType;
      // Disable retry for FormData requests because MultipartFile streams
      // can only be read once. Retrying will cause stream exhaustion errors
      // that manifest as connection errors in release mode.
      optionInterceptor.disableRetry = true;
      optionInterceptor.sendTimeout ??= _uploadSendTimeout;
    }

    return optionInterceptor;
  }

  Future<Response> get(
    String path, {
    Map<String, dynamic>? queryParameters,
    Options? options,
    CancelToken? cancelToken,
  }) async {
    try {
      final response = await _dioClient.get(
        path,
        queryParameters: queryParameters,
        options: optionInterceptor(options: options),
        cancelToken: cancelToken,
      );

      _checkResponseForErrors(response);

      return response;
    } on DioException catch (error) {
      throw _handleDioError(error);
    } on RemoteFailure {
      // Re-throw RemoteFailure exceptions from _checkResponseForErrors as-is
      rethrow;
    } catch (e) {
      throw UnknownFailure(messageData: e.toString());
    }
  }

  /// [idempotent] marks a POST that is safe to send twice (it only reads, or a repeat
  /// leaves the same result), so it is retried like a GET.
  Future<Response> post(
    String path, {
    dynamic body,
    bool formDataIsEnabled = false,
    bool idempotent = false,
    Map<String, dynamic>? queryParameters,
    Options? options,
    CancelToken? cancelToken,
  }) async {
    try {
      final opts = optionInterceptor(options: options, formDataIsEnabled: formDataIsEnabled);
      if (idempotent) opts.extra![_idempotentKey] = true;
      if (formDataIsEnabled && body is Map) {
        opts.extra!['_formBody'] = _serializableFields(body);
      }
      final response = await _dioClient.post(
        path,
        queryParameters: queryParameters,
        data: formDataIsEnabled ? FormData.fromMap(body) : body,
        options: opts,
        cancelToken: cancelToken,
      );

      _checkResponseForErrors(response);

      return response;
    } on DioException catch (error) {
      throw _handleDioError(error);
    } on RemoteFailure {
      // Re-throw RemoteFailure exceptions from _checkResponseForErrors as-is
      rethrow;
    } catch (e) {
      throw UnknownFailure(messageData: e.toString());
    }
  }

  Future<Response> put(
    String path, {
    dynamic body,
    Map<String, dynamic>? queryParameters,
    Options? options,
    bool formDataIsEnabled = false,
    CancelToken? cancelToken,
  }) async {
    try {
      final opts = optionInterceptor(options: options, formDataIsEnabled: formDataIsEnabled);
      if (formDataIsEnabled && body is Map) {
        opts.extra!['_formBody'] = _serializableFields(body);
      }
      final response = await _dioClient.put(
        path,
        queryParameters: queryParameters,
        data: formDataIsEnabled ? FormData.fromMap(body) : body,
        options: opts,
        cancelToken: cancelToken,
      );

      _checkResponseForErrors(response);

      return response;
    } on DioException catch (error) {
      throw _handleDioError(error);
    } on RemoteFailure {
      // Re-throw RemoteFailure exceptions from _checkResponseForErrors as-is
      rethrow;
    } catch (e) {
      throw UnknownFailure(messageData: e.toString());
    }
  }

  Future<Response> patch(
    String path, {
    dynamic body,
    Map<String, dynamic>? queryParameters,
    Options? options,
    bool formDataIsEnabled = false,
    CancelToken? cancelToken,
  }) async {
    try {
      final opts = optionInterceptor(options: options, formDataIsEnabled: formDataIsEnabled);
      if (formDataIsEnabled && body is Map) {
        opts.extra!['_formBody'] = _serializableFields(body);
      }
      final response = await _dioClient.patch(
        path,
        queryParameters: queryParameters,
        data: formDataIsEnabled ? FormData.fromMap(body) : body,
        options: opts,
        cancelToken: cancelToken,
      );

      _checkResponseForErrors(response);

      return response;
    } on DioException catch (error) {
      throw _handleDioError(error);
    } on RemoteFailure {
      // Re-throw RemoteFailure exceptions from _checkResponseForErrors as-is
      rethrow;
    } catch (e) {
      throw UnknownFailure(messageData: e.toString());
    }
  }

  Future<Response> delete(
    String path, {
    Map<String, dynamic>? body,
    Map<String, dynamic>? queryParameters,
    Options? options,
    CancelToken? cancelToken,
  }) async {
    try {
      final response = await _dioClient.delete(
        path,
        queryParameters: queryParameters,
        data: body,
        options: optionInterceptor(options: options),
        cancelToken: cancelToken,
      );

      _checkResponseForErrors(response);

      return response;
    } on DioException catch (error) {
      throw _handleDioError(error);
    } on RemoteFailure {
      // Re-throw RemoteFailure exceptions from _checkResponseForErrors as-is
      rethrow;
    } catch (e) {
      throw UnknownFailure(messageData: e.toString());
    }
  }

  void _checkResponseForErrors(Response response) {
    if (response.data == null) return;

    final data = response.data;
    if (data is! Map<String, dynamic>) return;

    final int statusCode = response.statusCode ?? data['statusCode'] ?? 0;

    final dynamic errorField = data['error'];
    final bool hasError = (errorField is bool && errorField) ||
        (errorField is! bool && errorField != null && errorField.toString().isNotEmpty) ||
        (data['ConflictException'] != null && data['ConflictException'].toString().isNotEmpty);

    if (!hasError && statusCode < 400) return;

    final error = data['error']?.toString();
    final message = data['message']?.toString();

    final errorMessage = (error != null && message != null)
        ? ((error == message || error.contains(message)) ? error : '$error - $message')
        : error ?? message ?? parseErrorMessage(data) ?? Translate.current.unknown_error;

    switch (statusCode) {
      case 301:
        throw RedirectFailure(message: errorMessage, data: data);
      case 400:
        throw BadRequestFailure(message: errorMessage, data: data);
      case 401:
      case 403:
        throw UnauthorizedFailure(message: errorMessage, data: data);
      case 404:
        throw NotFoundFailure(message: errorMessage, data: data);
      case 409:
        if (data['data'] is List &&
            (data['data'] as List).isNotEmpty &&
            (data['data'] as List).first is Map<String, dynamic> &&
            ((data['data'] as List).first as Map<String, dynamic>).containsKey('visitDate')) {
          throw ConflictFailure.fromVisitConflict(
            message: errorMessage,
            conflictData: data['data'] as List<dynamic>,
          );
        }
        throw ConflictFailure(message: errorMessage, data: data);
      default:
        if (statusCode >= 500) {
          throw InternalServerErrorFailure(message: errorMessage, data: data);
        } else {
          throw UnknownFailure(messageData: errorMessage, data: data);
        }
    }
  }

  RemoteFailure _handleDioError(DioException error) {
    if (error.type == DioExceptionType.cancel) return const CancelledFailure();

    final errorMessage = parseErrorMessage(error.response?.data) ?? Translate.current.unknown_error;

    switch (error.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
        return FetchDataFailure(message: 'Request timeout: $errorMessage');

      case DioExceptionType.badResponse:
        final responseData = error.response?.data;
        switch (error.response?.statusCode) {
          case StatusCode.badRequest:
            return BadRequestFailure(message: errorMessage, data: responseData);
          case StatusCode.unauthorized:
          case StatusCode.forbidden:
            return UnauthorizedFailure(message: errorMessage, data: responseData);
          case StatusCode.notFound:
            return NotFoundFailure(message: errorMessage, data: responseData);
          case StatusCode.conflict:
            if (responseData is Map<String, dynamic> &&
                responseData['data'] is List &&
                (responseData['data'] as List).isNotEmpty &&
                (responseData['data'] as List).first is Map<String, dynamic> &&
                ((responseData['data'] as List).first as Map<String, dynamic>).containsKey('visitDate')) {
              return ConflictFailure.fromVisitConflict(
                message: errorMessage,
                conflictData: responseData['data'] as List<dynamic>,
              );
            }
            return ConflictFailure(message: errorMessage, data: responseData);
          case StatusCode.internalServerError:
            return InternalServerErrorFailure(message: errorMessage, data: responseData);
          default:
            return UnknownFailure(messageData: errorMessage, data: responseData);
        }

      case DioExceptionType.connectionError:
        return InternetFailure();

      case DioExceptionType.unknown:
        // Check the underlying error to determine if it's actually an internet issue
        final underlyingError = error.error;
        if (underlyingError != null) {
          final errorString = underlyingError.toString().toLowerCase();
          // Only return InternetFailure for actual network-related issues
          if (errorString.contains('socketexception') ||
              errorString.contains('connection refused') ||
              errorString.contains('network is unreachable') ||
              errorString.contains('no route to host') ||
              errorString.contains('connection reset')) {
            return InternetFailure();
          }
        }
        // For other unknown errors, return UnknownFailure with details
        final detailedMessage = error.error?.toString() ?? errorMessage;
        log('DioExceptionType.unknown: $detailedMessage', name: 'APIClient');
        return UnknownFailure(messageData: detailedMessage);

      default:
        return UnknownFailure(messageData: errorMessage);
    }
  }

  Future<Response<T>> fetch<T>(RequestOptions requestOptions) {
    return _dioClient.fetch<T>(requestOptions);
  }

  /// Returns a shallow copy of [map] keyed by string, keeping [MultipartFile]
  /// entries so a retry after token refresh can rebuild the [FormData] by
  /// cloning them (their streams are re-openable via [MultipartFile.clone]).
  static Map<String, dynamic> _serializableFields(Map map) {
    final result = <String, dynamic>{};
    map.forEach(
      (key, value) {
        result[key.toString()] = value;
      },
    );
    return result;
  }

  void updateHeaders({required Map<String, dynamic> headers}) {
    _dioClient.options.headers.addAll(headers);
  }

  void removeHeader({required String key}) {
    _dioClient.options.headers.remove(key);
  }
}

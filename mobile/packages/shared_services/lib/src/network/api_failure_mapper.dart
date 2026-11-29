import 'package:app_core/app_core.dart';
import 'package:dio/dio.dart';

import 'problem_details.dart';

/// Maps HTTP transport outcomes to `app_core` failures.
///
/// The stable API `code` is preserved in [Failure.code]. User-facing messages are produced
/// by the applications from that code, never from server text.
abstract final class ApiFailureMapper {
  static Failure fromDioException(DioException exception) {
    switch (exception.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
      case DioExceptionType.transformTimeout:
        return const NetworkFailure(
          message: 'The request timed out.',
          code: 'timeout',
        );
      case DioExceptionType.connectionError:
        return const NetworkFailure(
          message: 'The server could not be reached.',
          code: 'connection_error',
        );
      case DioExceptionType.cancel:
        return const UnknownFailure(
          message: 'The request was cancelled.',
          code: 'cancelled',
        );
      case DioExceptionType.badCertificate:
        return const NetworkFailure(
          message: 'The server certificate was rejected.',
          code: 'bad_certificate',
        );
      case DioExceptionType.badResponse:
      case DioExceptionType.unknown:
        final response = exception.response;
        if (response == null) {
          return const NetworkFailure(
            message: 'The request failed before a response was received.',
            code: 'connection_error',
          );
        }
        return fromResponse(
          statusCode: response.statusCode ?? 0,
          body: response.data,
          retryAfterHeader: response.headers.value('retry-after'),
        );
    }
  }

  static Failure fromResponse({
    required int statusCode,
    required Object? body,
    String? retryAfterHeader,
  }) {
    final problem = ProblemDetails.tryParse(body, fallbackStatus: statusCode);
    final code = problem?.code ?? 'http_$statusCode';
    final message = problem?.title ?? 'Request failed with status $statusCode.';

    return switch (statusCode) {
      400 || 422 => ValidationFailure(message: message, code: code),
      401 => UnauthorizedFailure(message: message, code: code),
      403 => ForbiddenFailure(message: message, code: code),
      404 => NotFoundFailure(message: message, code: code),
      409 => ConflictFailure(message: message, code: code),
      429 => RateLimitedFailure(
        message: message,
        code: code,
        retryAfter: _retryAfter(retryAfterHeader),
      ),
      >= 500 && < 600 => ServerFailure(message: message, code: code),
      _ => UnknownFailure(message: message, code: code),
    };
  }

  static Duration? _retryAfter(String? header) {
    final seconds = header == null ? null : int.tryParse(header.trim());
    return seconds == null || seconds < 0 ? null : Duration(seconds: seconds);
  }
}

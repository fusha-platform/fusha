import 'package:app_core/app_core.dart';
import 'package:networking/exports.dart' as sdk;

import 'problem_details.dart';

/// Maps SDK networking failures to `app_core` failures.
///
/// The stable API `code` is preserved in [Failure.code]. User-facing messages are produced
/// by the applications from that code, never from server text.
abstract final class ApiFailureMapper {
  static Failure fromRemoteFailure(sdk.RemoteFailure failure) =>
      switch (failure) {
        sdk.CancelledFailure() => const UnknownFailure(
          message: 'The request was cancelled.',
          code: 'cancelled',
        ),
        sdk.FetchDataFailure() => const NetworkFailure(
          message: 'The request timed out.',
          code: 'timeout',
        ),
        sdk.InternetFailure() => const NetworkFailure(
          message: 'The server could not be reached.',
          code: 'connection_error',
        ),
        _ => switch (_statusOf(failure)) {
          final status? => fromResponse(statusCode: status, body: failure.data),
          null => const UnknownFailure(
            message: 'The request failed.',
            code: 'unknown_error',
          ),
        },
      };

  static Failure fromResponse({
    required int statusCode,
    required Object? body,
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
      429 => RateLimitedFailure(message: message, code: code),
      >= 500 && < 600 => ServerFailure(message: message, code: code),
      _ => UnknownFailure(message: message, code: code),
    };
  }

  // The SDK reports 401 and 403 as one failure type and folds statuses it does not name
  // (422, 429, 502...) into UnknownFailure, so the Problem Details `status` decides first.
  static int? _statusOf(sdk.RemoteFailure failure) {
    final data = failure.data;
    if (data is Map && data['status'] is int) return data['status'] as int;
    return switch (failure) {
      sdk.BadRequestFailure() => 400,
      sdk.UnauthorizedFailure() => 401,
      sdk.NotFoundFailure() => 404,
      sdk.ConflictFailure() => 409,
      sdk.InternalServerErrorFailure() => 500,
      _ => null,
    };
  }
}

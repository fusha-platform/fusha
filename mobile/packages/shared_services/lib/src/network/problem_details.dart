/// A parsed RFC 9457 Problem Details response with Fusha's stable `code` (ADR-0005).
final class ProblemDetails {
  const ProblemDetails({
    required this.status,
    required this.code,
    this.title,
    this.detail,
    this.requestId,
    this.retryable = false,
    this.fieldErrors = const [],
  });

  final int status;

  /// Stable application code. User-facing text is localized from this value.
  final String code;
  final String? title;

  /// Safe server text, for diagnostics only. Do not display it directly.
  final String? detail;
  final String? requestId;
  final bool retryable;
  final List<ProblemFieldError> fieldErrors;

  /// Parses a decoded JSON body. Returns null when the body is not a problem document.
  static ProblemDetails? tryParse(Object? body, {required int fallbackStatus}) {
    if (body is! Map) return null;
    final code = body['code'];
    if (code is! String || code.isEmpty) return null;

    final status = body['status'];
    final errors = body['errors'];
    return ProblemDetails(
      status: status is int ? status : fallbackStatus,
      code: code,
      title: _string(body['title']),
      detail: _string(body['detail']),
      requestId: _string(body['requestId']),
      retryable: body['retryable'] == true,
      fieldErrors: errors is List
          ? errors
                .whereType<Map>()
                .map(
                  (e) => ProblemFieldError(
                    field: _string(e['field']) ?? '',
                    code: _string(e['code']) ?? '',
                  ),
                )
                .toList(growable: false)
          : const [],
    );
  }

  static String? _string(Object? value) => value is String ? value : null;
}

final class ProblemFieldError {
  const ProblemFieldError({required this.field, required this.code});

  final String field;
  final String code;
}

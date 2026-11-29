import '../failure.dart';

/// Too many requests (HTTP 429). [retryAfter] is set when the server provides it.
final class RateLimitedFailure extends Failure {
  const RateLimitedFailure({
    required super.message,
    super.code,
    this.retryAfter,
  });

  final Duration? retryAfter;
}

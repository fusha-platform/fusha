import '../failure.dart';

/// The resource does not exist or is not visible to the caller (HTTP 404).
final class NotFoundFailure extends Failure {
  const NotFoundFailure({required super.message, super.code});
}

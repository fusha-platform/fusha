import '../failure.dart';

/// The caller is authenticated but not permitted to perform the operation (HTTP 403).
///
/// Unlike [UnauthorizedFailure], this must not end the session.
final class ForbiddenFailure extends Failure {
  const ForbiddenFailure({required super.message, super.code});
}

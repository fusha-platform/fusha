import '../failure.dart';

/// The request conflicts with the current server state (HTTP 409).
///
/// Callers should refetch the authoritative state instead of retrying blindly.
final class ConflictFailure extends Failure {
  const ConflictFailure({required super.message, super.code});
}

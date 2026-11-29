import 'package:app_core/app_core.dart';
import 'package:test/test.dart';

void main() {
  test('API failure types keep message and code', () {
    const failures = <Failure>[
      ForbiddenFailure(message: 'Forbidden', code: 'forbidden'),
      NotFoundFailure(message: 'Not found', code: 'not_found'),
      ConflictFailure(message: 'Conflict', code: 'state_conflict'),
      RateLimitedFailure(message: 'Slow down', code: 'rate_limited'),
    ];

    expect(failures.map((f) => f.code), [
      'forbidden',
      'not_found',
      'state_conflict',
      'rate_limited',
    ]);
  });

  test('RateLimitedFailure carries an optional retry delay', () {
    const failure = RateLimitedFailure(
      message: 'Slow down',
      retryAfter: Duration(seconds: 30),
    );

    expect(failure.retryAfter, const Duration(seconds: 30));
  });
}

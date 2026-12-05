import 'package:flutter_test/flutter_test.dart';
import 'package:networking/exports.dart';

DioException _error(String method, DioExceptionType type, {int? status, bool idempotent = false}) {
  final options = RequestOptions(path: '/x', method: method, extra: {if (idempotent) 'idempotent': true});

  return DioException(
    requestOptions: options,
    type: type,
    response: status == null ? null : Response(requestOptions: options, statusCode: status),
  );
}

void main() {
  group('retry policy', () {
    test('mutations are not retried on server errors or receive timeouts', () async {
      for (final method in ['POST', 'PUT', 'PATCH', 'DELETE']) {
        expect(await APIClient.shouldRetry(_error(method, DioExceptionType.badResponse, status: 500), 1), isFalse);
        expect(await APIClient.shouldRetry(_error(method, DioExceptionType.receiveTimeout), 1), isFalse);
        expect(await APIClient.shouldRetry(_error(method, DioExceptionType.connectionError), 1), isFalse);
      }
    });

    test('a POST marked idempotent is retried like a read', () async {
      expect(await APIClient.shouldRetry(_error('POST', DioExceptionType.badResponse, status: 503, idempotent: true), 1), isTrue);
      expect(await APIClient.shouldRetry(_error('POST', DioExceptionType.receiveTimeout, idempotent: true), 1), isTrue);
      expect(
          await APIClient.shouldRetry(_error('POST', DioExceptionType.badResponse, status: 400, idempotent: true), 1), isFalse);
    });

    test('any method is retried when the connection never opened', () async {
      expect(await APIClient.shouldRetry(_error('POST', DioExceptionType.connectionTimeout), 1), isTrue);
    });

    test('reads are retried on transient failures only', () async {
      expect(await APIClient.shouldRetry(_error('GET', DioExceptionType.badResponse, status: 503), 1), isTrue);
      expect(await APIClient.shouldRetry(_error('GET', DioExceptionType.receiveTimeout), 1), isTrue);
      expect(await APIClient.shouldRetry(_error('GET', DioExceptionType.badResponse, status: 404), 1), isFalse);
      expect(await APIClient.shouldRetry(_error('GET', DioExceptionType.cancel), 1), isFalse);
    });
  });

  test('a cancelled request throws CancelledFailure', () async {
    final client = APIClient(baseURL: 'http://localhost:1');
    final token = CancelToken()..cancel();

    expect(client.get('/x', cancelToken: token), throwsA(isA<CancelledFailure>()));
  });
}

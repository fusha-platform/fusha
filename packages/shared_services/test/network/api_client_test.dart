import 'dart:convert';
import 'dart:typed_data';

import 'package:app_core/app_core.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_services/shared_services.dart';

/// Records requests and replies with a scripted response. No real network.
final class FakeAdapter implements HttpClientAdapter {
  FakeAdapter(this.reply);

  ResponseBody Function(RequestOptions options) reply;
  final List<RequestOptions> requests = [];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    requests.add(options);
    return reply(options);
  }

  @override
  void close({bool force = false}) {}
}

ResponseBody jsonBody(
  Object body,
  int status, {
  String contentType = 'application/json',
  Map<String, List<String>> headers = const {},
}) => ResponseBody.fromString(
  jsonEncode(body),
  status,
  headers: {
    Headers.contentTypeHeader: [contentType],
    ...headers,
  },
);

final class FixedToken implements AccessTokenProvider {
  const FixedToken(this.token);
  final String? token;

  @override
  Future<String?> currentAccessToken() async => token;
}

Map<String, Object?> problem(int status, String code) => {
  'type': 'about:blank',
  'title': 'Problem',
  'status': status,
  'code': code,
  'requestId': 'req-1',
};

void main() {
  late FakeAdapter adapter;

  ApiClient client({
    AccessTokenProvider tokens = const NoAccessTokenProvider(),
  }) => ApiClient(
    config: ApiConfig(baseUrl: Uri.parse('https://api.example.test/')),
    localeTag: () => 'ar',
    accessTokens: tokens,
    httpClientAdapter: adapter,
  );

  setUp(() {
    adapter = FakeAdapter((_) => jsonBody({'status': 'ok'}, 200));
  });

  group('requests', () {
    test('target /api/v1 and send correlation and locale headers', () async {
      final result = await client().get('/me', decode: (json) => json);

      expect(result, isA<Success<Object?>>());
      final request = adapter.requests.single;
      expect(request.uri.toString(), 'https://api.example.test/api/v1/me');
      expect(request.headers['Accept-Language'], 'ar');
      expect(
        request.headers['X-Request-Id'],
        matches(RegExp(r'^[0-9a-f]{32}$')),
      );
      expect(request.headers.containsKey('Authorization'), isFalse);
    });

    test('attach a Bearer token only when a session exists', () async {
      await client(
        tokens: const FixedToken('abc'),
      ).get('/me', decode: (json) => json);
      expect(adapter.requests.single.headers['Authorization'], 'Bearer abc');
    });

    test('decode successful bodies through the feature decoder', () async {
      final result = await client().get(
        '/me',
        decode: (json) => (json! as Map)['status'] as String,
      );
      expect(
        result.fold(onSuccess: (value) => value, onFailure: (_) => 'failed'),
        'ok',
      );
    });

    test(
      'report a decode_error when the body has an unexpected shape',
      () async {
        final result = await client().get(
          '/me',
          decode: (json) => (json! as List).length,
        );
        expect(
          result.fold(
            onSuccess: (_) => null,
            onFailure: (failure) => failure.code,
          ),
          'decode_error',
        );
      },
    );
  });

  group('problem details mapping', () {
    final cases = <int, (String, Type)>{
      400: ('validation_failed', ValidationFailure),
      401: ('unauthenticated', UnauthorizedFailure),
      403: ('forbidden', ForbiddenFailure),
      404: ('not_found', NotFoundFailure),
      409: ('state_conflict', ConflictFailure),
      429: ('rate_limited', RateLimitedFailure),
      503: ('service_unavailable', ServerFailure),
    };

    cases.forEach((status, expected) {
      test('maps $status to ${expected.$2} with code ${expected.$1}', () async {
        adapter.reply = (_) => jsonBody(
          problem(status, expected.$1),
          status,
          contentType: 'application/problem+json',
        );
        final result = await client().get('/x', decode: (json) => json);
        final failure = result.fold(
          onSuccess: (_) => null,
          onFailure: (f) => f,
        );
        expect(failure.runtimeType, expected.$2);
        expect(failure!.code, expected.$1);
      });
    });

    test('reads Retry-After for rate limiting', () async {
      adapter.reply = (_) => jsonBody(
        problem(429, 'rate_limited'),
        429,
        contentType: 'application/problem+json',
        headers: {
          'retry-after': ['30'],
        },
      );
      final result = await client().get('/x', decode: (json) => json);
      final failure = result.fold(onSuccess: (_) => null, onFailure: (f) => f);
      expect(
        (failure! as RateLimitedFailure).retryAfter,
        const Duration(seconds: 30),
      );
    });

    test(
      'falls back to http_<status> when the body is not a problem document',
      () async {
        adapter.reply = (_) => ResponseBody.fromString('<html>', 502);
        final result = await client().get('/x', decode: (json) => json);
        final failure = result.fold(
          onSuccess: (_) => null,
          onFailure: (f) => f,
        );
        expect(failure, isA<ServerFailure>());
        expect(failure!.code, 'http_502');
      },
    );

    test('maps connection errors to NetworkFailure', () async {
      adapter.reply = (options) => throw DioException.connectionError(
        requestOptions: options,
        reason: 'offline',
      );
      final result = await client().get('/x', decode: (json) => json);
      final failure = result.fold(onSuccess: (_) => null, onFailure: (f) => f);
      expect(failure, isA<NetworkFailure>());
      expect(failure!.code, 'connection_error');
    });
  });

  group('ProblemDetails.tryParse', () {
    test('parses field errors', () {
      final parsed = ProblemDetails.tryParse({
        ...problem(400, 'validation_failed'),
        'errors': [
          {'field': 'email', 'code': 'isEmail'},
        ],
      }, fallbackStatus: 400);
      expect(parsed!.fieldErrors.single.field, 'email');
      expect(parsed.fieldErrors.single.code, 'isEmail');
    });

    test('rejects bodies without a code', () {
      expect(
        ProblemDetails.tryParse({'status': 400}, fallbackStatus: 400),
        isNull,
      );
      expect(ProblemDetails.tryParse('text', fallbackStatus: 400), isNull);
    });
  });

  group('ApiConfig', () {
    test('normalizes the base URL and exposes the versioned API path', () {
      final config = ApiConfig(baseUrl: Uri.parse('https://api.example.test/'));
      expect(config.apiBaseUrl, 'https://api.example.test/api/v1');
    });

    test('rejects non-http URLs', () {
      expect(
        () => ApiConfig(baseUrl: Uri.parse('ftp://x')),
        throwsArgumentError,
      );
      expect(
        () => ApiConfig(baseUrl: Uri.parse('/relative')),
        throwsArgumentError,
      );
    });
  });
}

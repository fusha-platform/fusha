import 'dart:ui' show Locale;

import 'package:app_core/app_core.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:localization/generated/l10n.dart';
import 'package:networking/exports.dart'
    show
        DioException,
        Interceptor,
        RequestInterceptorHandler,
        RequestOptions,
        Response;
import 'package:shared_services/shared_services.dart';

/// Answers requests in place of the network and records them, after Fusha's own
/// interceptors have run. No real network.
final class FakeServer extends Interceptor {
  FakeServer(this.reply);

  Response<Object?> Function(RequestOptions options) reply;
  final List<RequestOptions> requests = [];

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    requests.add(options);
    try {
      final response = reply(options);
      if (options.validateStatus(response.statusCode)) {
        handler.resolve(response);
      } else {
        handler.reject(
          .badResponse(
            statusCode: response.statusCode!,
            requestOptions: options,
            response: response,
          ),
        );
      }
    } on DioException catch (error) {
      handler.reject(error);
    }
  }
}

Response<Object?> Function(RequestOptions) respond(Object? body, int status) =>
    (options) =>
        Response(requestOptions: options, data: body, statusCode: status);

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
  late FakeServer server;

  ApiClient client({
    AccessTokenProvider tokens = const NoAccessTokenProvider(),
  }) => ApiClient(
    config: ApiConfig(baseUrl: .parse('https://api.example.test/')),
    localeTag: () => 'ar',
    accessTokens: tokens,
    transport: server,
  );

  setUpAll(() async {
    // SDK networking words the failures it cannot read from the body with Translate.
    await Translate.load(const Locale('en'));
  });

  setUp(() {
    server = FakeServer(respond({'status': 'ok'}, 200));
  });

  group('requests', () {
    test('target /api/v1 and send correlation and locale headers', () async {
      final result = await client().get('/me', decode: (json) => json);

      expect(result, isA<Success<Object?>>());
      final request = server.requests.single;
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
      expect(server.requests.single.headers['Authorization'], 'Bearer abc');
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
      422: ('validation_failed', ValidationFailure),
      429: ('rate_limited', RateLimitedFailure),
      503: ('service_unavailable', ServerFailure),
    };

    cases.forEach((status, expected) {
      test('maps $status to ${expected.$2} with code ${expected.$1}', () async {
        server.reply = respond(problem(status, expected.$1), status);
        final result = await client().get('/x', decode: (json) => json);
        final failure = result.fold(
          onSuccess: (_) => null,
          onFailure: (f) => f,
        );
        expect(failure.runtimeType, expected.$2);
        expect(failure!.code, expected.$1);
      });
    });

    test(
      'falls back to http_<status> when the body is not a problem document',
      () async {
        server.reply = respond('<html>', 500);
        final result = await client().get('/x', decode: (json) => json);
        final failure = result.fold(
          onSuccess: (_) => null,
          onFailure: (f) => f,
        );
        expect(failure, isA<ServerFailure>());
        expect(failure!.code, 'http_500');
      },
    );

    test(
      'reports unknown_error when neither the body nor the SDK names the status',
      () async {
        server.reply = respond('<html>', 502);
        final result = await client().get('/x', decode: (json) => json);
        final failure = result.fold(
          onSuccess: (_) => null,
          onFailure: (f) => f,
        );
        expect(failure, isA<UnknownFailure>());
        expect(failure!.code, 'unknown_error');
      },
    );

    test('maps connection errors to NetworkFailure', () async {
      server.reply = (options) => throw DioException.connectionError(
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
      final config = ApiConfig(baseUrl: .parse('https://api.example.test/'));
      expect(config.apiBaseUrl, 'https://api.example.test/api/v1');
    });

    test('rejects non-http URLs', () {
      expect(() => ApiConfig(baseUrl: .parse('ftp://x')), throwsArgumentError);
      expect(
        () => ApiConfig(baseUrl: .parse('/relative')),
        throwsArgumentError,
      );
    });
  });
}

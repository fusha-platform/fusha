import 'package:app_core/app_core.dart';
import 'package:customer_mobile/features/home/data/api_home_feed_repository.dart';
import 'package:customer_mobile/features/home/domain/home_feed.dart';
import 'package:customer_mobile/features/home/presentation/cubit/home_cubit.dart';
import 'package:flutter/widgets.dart' show Locale;
import 'package:flutter_test/flutter_test.dart';
import 'package:localization/generated/l10n.dart';
import 'package:networking/exports.dart'
    show Interceptor, RequestInterceptorHandler, RequestOptions, Response;
import 'package:shared_services/shared_services.dart';

class _Server extends Interceptor {
  _Server(this.status, this.body);

  final int status;
  final Object? body;
  final List<RequestOptions> requests = [];

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    requests.add(options);
    final response = Response<Object?>(
      requestOptions: options,
      data: body,
      statusCode: status,
    );
    if (options.validateStatus(status)) {
      handler.resolve(response);
    } else {
      handler.reject(
        .badResponse(
          statusCode: status,
          requestOptions: options,
          response: response,
        ),
      );
    }
  }
}

ApiHomeFeedRepository _repo(_Server server, {String locale = 'ar-PS'}) =>
    ApiHomeFeedRepository(
      ApiClient(
        config: ApiConfig(baseUrl: .parse('https://api.example.test')),
        localeTag: () => locale,
        transport: server,
      ),
    );

class _Scripted implements HomeFeedRepository {
  _Scripted(this.results);

  final List<Object> results;

  @override
  Future<HomeFeed> load() async {
    final next = results.removeAt(0);
    if (next is HomeFeed) return next;
    throw next;
  }
}

void main() {
  setUpAll(() => Translate.load(const Locale('en')));

  group('ApiHomeFeedRepository', () {
    test('reads localized categories from the customer endpoint', () async {
      final server = _Server(200, {
        'items': [
          {'id': 'a', 'code': 'events', 'name': 'فعاليات'},
        ],
      });

      final feed = await _repo(server).load();

      expect(feed.categories.single.name, 'فعاليات');
      expect(feed.categories.single.id, 'a');
      expect(feed.isEmpty, isTrue);
      final request = server.requests.single;
      expect(
        request.uri.toString(),
        'https://api.example.test/api/v1/customer/activity-categories',
      );
      expect(request.headers['Accept-Language'], 'ar-PS');
    });

    test('throws the mapped failure so the screen shows the error', () async {
      final server = _Server(500, {
        'type': 'about:blank',
        'title': 'Error',
        'status': 500,
        'code': 'internal_error',
      });

      await expectLater(_repo(server).load(), throwsA(isA<Failure>()));
    });
  });

  group('HomeCubit refresh', () {
    test('first load fails, retry succeeds', () async {
      final cubit = HomeCubit(_Scripted([StateError('x'), const HomeFeed()]));
      expect(await cubit.load(), isFalse);
      expect(cubit.state, isA<HomeFailed>());
      expect(await cubit.load(), isTrue);
      expect(cubit.state, isA<HomeLoaded>());
    });

    test('a failed refresh keeps content and the selected category', () async {
      const feed = HomeFeed(
        categories: [ExperienceCategory(id: 'a', name: 'A')],
      );
      final cubit = HomeCubit(_Scripted([feed, StateError('x'), feed]));
      await cubit.load();
      cubit.selectCategory('a');

      expect(await cubit.load(), isFalse);
      expect((cubit.state as HomeLoaded).selectedCategoryId, 'a');

      expect(await cubit.load(), isTrue);
      expect((cubit.state as HomeLoaded).selectedCategoryId, 'a');
    });
  });
}

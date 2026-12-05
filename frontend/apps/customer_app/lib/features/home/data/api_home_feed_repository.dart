import 'package:app_core/app_core.dart';
import 'package:shared_services/shared_services.dart';

import '../domain/home_feed.dart';

/// Experiences, featured and curated sections are not served until publication exists in the
/// backend, so the feed holds categories only.
class ApiHomeFeedRepository implements HomeFeedRepository {
  const ApiHomeFeedRepository(this._api);

  final ApiClient _api;

  @override
  Future<HomeFeed> load() async {
    final result = await _api.get<List<ExperienceCategory>>(
      '/customer/activity-categories',
      decode: (json) => [
        for (final item in (json! as Map<String, Object?>)['items']! as List)
          ExperienceCategory(
            id: (item as Map<String, Object?>)['id']! as String,
            name: item['name']! as String,
          ),
      ],
    );
    return switch (result) {
      Success(:final data) => HomeFeed(categories: data),
      Failed(:final failure) => throw failure,
    };
  }
}

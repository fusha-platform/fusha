import 'package:nerd/nerd.dart';

import '../../domain/home_feed.dart';

sealed class HomeState {
  const HomeState();
}

class HomeLoading extends HomeState {
  const HomeLoading();
}

class HomeFailed extends HomeState {
  const HomeFailed();
}

class HomeLoaded extends HomeState {
  const HomeLoaded(this.feed, {this.selectedCategoryId});

  final HomeFeed feed;
  final String? selectedCategoryId;

  List<ExperienceSummary> _filter(List<ExperienceSummary> items) =>
      selectedCategoryId == null
      ? items
      : items.where((e) => e.categoryId == selectedCategoryId).toList();

  List<ExperienceSummary> get featured => _filter(feed.featured);

  List<HomeSection> get sections => [
    for (final s in feed.sections)
      if (_filter(s.experiences) case final items when items.isNotEmpty)
        HomeSection(id: s.id, title: s.title, experiences: items),
  ];

  bool get hasNoResults => featured.isEmpty && sections.isEmpty;
}

class HomeCubit extends Cubit<HomeState> {
  HomeCubit(this._repository) : super(const HomeLoading());

  final HomeFeedRepository _repository;

  /// Returns false when a refresh failed and the content already shown was kept.
  Future<bool> load() async {
    final current = state;
    if (current is! HomeLoaded) emit(const HomeLoading());
    try {
      final feed = await _repository.load();
      if (isClosed) return true;
      emit(
        HomeLoaded(
          feed,
          selectedCategoryId: current is HomeLoaded
              ? current.selectedCategoryId
              : null,
        ),
      );
      return true;
    } on Object {
      if (isClosed) return false;
      if (current is! HomeLoaded) emit(const HomeFailed());
      return false;
    }
  }

  void selectCategory(String? id) {
    if (state case HomeLoaded(:final feed)) {
      emit(HomeLoaded(feed, selectedCategoryId: id));
    }
  }
}

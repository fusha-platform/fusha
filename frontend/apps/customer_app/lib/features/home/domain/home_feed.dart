class ExperienceCategory {
  const ExperienceCategory({required this.id, required this.name});

  final String id;
  final String name;
}

class ExperienceSummary {
  const ExperienceSummary({
    required this.id,
    required this.title,
    required this.providerName,
    required this.areaName,
    required this.categoryId,
    this.priceLabel,
  });

  final String id;
  final String title;
  final String providerName;
  final String areaName;
  final String categoryId;
  final String? priceLabel;
}

class HomeSection {
  const HomeSection({
    required this.id,
    required this.title,
    required this.experiences,
  });

  final String id;
  final String title;
  final List<ExperienceSummary> experiences;
}

class HomeFeed {
  const HomeFeed({
    this.categories = const [],
    this.featured = const [],
    this.sections = const [],
  });

  final List<ExperienceCategory> categories;
  final List<ExperienceSummary> featured;
  final List<HomeSection> sections;

  bool get isEmpty => featured.isEmpty && sections.isEmpty;
}

abstract interface class HomeFeedRepository {
  Future<HomeFeed> load();
}

import 'package:design_system/design_system.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nerd/nerd.dart';

import '../../../../core/di/injection.dart';
import '../../../../generated/l10n.dart';
import '../../domain/home_feed.dart';
import '../cubit/home_cubit.dart';
import '../widgets/home_header.dart';
import '../widgets/home_sections.dart';

class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (_) => HomeCubit(getIt<HomeFeedRepository>())..load(),
      child: const HomeView(),
    );
  }
}

class HomeView extends StatelessWidget {
  const HomeView({super.key});

  @override
  Widget build(BuildContext context) {
    final cubit = context.read<HomeCubit>();
    final state = context.watch<HomeCubit>().state;
    final l10n = AppLocalizations.of(context);

    return Scaffold(
      body: RefreshIndicator(
        onRefresh: () async {
          final messenger = ScaffoldMessenger.of(context);
          if (!await cubit.load()) {
            messenger.showSnackBar(
              SnackBar(content: Text(l10n.homeRefreshFailed)),
            );
          }
        },
        child: CustomScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            const SliverToBoxAdapter(child: HomeHeader()),
            switch (state) {
              HomeLoading() => const SliverToBoxAdapter(child: HomeSkeleton()),
              HomeFailed() => SliverToBoxAdapter(
                child: HomeMessage(
                  icon: Icons.wifi_off_outlined,
                  title: l10n.homeErrorTitle,
                  body: l10n.homeErrorBody,
                  actionLabel: l10n.homeRetry,
                  onAction: cubit.load,
                ),
              ),
              HomeLoaded() when state.feed.isEmpty => SliverList.list(
                children: [
                  if (state.feed.categories.isNotEmpty)
                    IgnorePointer(
                      child: CategoryRail(
                        categories: state.feed.categories,
                        selectedId: null,
                        onSelected: (_) {},
                      ),
                    ),
                  HomeMessage(
                    icon: Icons.explore_outlined,
                    title: l10n.homeEmptyTitle,
                    body: l10n.homeEmptyBody,
                  ),
                ],
              ),
              HomeLoaded() => SliverList.list(
                children: [
                  const SizedBox(height: AppSpacing.xs),
                  CategoryRail(
                    categories: state.feed.categories,
                    selectedId: state.selectedCategoryId,
                    onSelected: cubit.selectCategory,
                  ),
                  if (state.hasNoResults)
                    HomeMessage(
                      icon: Icons.filter_list_off_outlined,
                      title: l10n.homeNoResultsTitle,
                      body: l10n.homeNoResultsBody,
                      actionLabel: l10n.homeCategoryAll,
                      onAction: () => cubit.selectCategory(null),
                    ),
                  if (state.featured.isNotEmpty) ...[
                    const SizedBox(height: AppSpacing.md),
                    ExperienceRail(
                      title: l10n.homeFeaturedTitle,
                      experiences: state.featured,
                      tone: .featured,
                    ),
                  ],
                  for (final section in state.sections) ...[
                    const SizedBox(height: AppSpacing.xl),
                    ExperienceRail(
                      title: section.title,
                      experiences: section.experiences,
                    ),
                  ],
                  SizedBox(
                    height:
                        MediaQuery.paddingOf(context).bottom + AppSpacing.xl,
                  ),
                ],
              ),
            },
          ],
        ),
      ),
    );
  }
}

import 'package:design_system/design_system.dart';
import 'package:material_ui/material_ui.dart';

import '../../../../generated/l10n.dart';
import '../../domain/home_feed.dart';
import 'experience_card.dart';

class CategoryRail extends StatelessWidget {
  const CategoryRail({
    super.key,
    required this.categories,
    required this.selectedId,
    required this.onSelected,
  });

  final List<ExperienceCategory> categories;
  final String? selectedId;
  final ValueChanged<String?> onSelected;

  @override
  Widget build(BuildContext context) {
    final all = AppLocalizations.of(context).homeCategoryAll;
    return SingleChildScrollView(
      scrollDirection: .horizontal,
      padding: const .symmetric(
        horizontal: AppSpacing.md,
        vertical: AppSpacing.xs,
      ),
      child: Row(
        children: [
          AppChoiceChip<String?>(
            label: all,
            value: null,
            selectedValue: selectedId,
            onSelected: onSelected,
          ),
          for (final category in categories) ...[
            const SizedBox(width: AppSpacing.xs),
            AppChoiceChip<String?>(
              label: category.name,
              value: category.id,
              selectedValue: selectedId,
              onSelected: onSelected,
            ),
          ],
        ],
      ),
    );
  }
}

class ExperienceRail extends StatelessWidget {
  const ExperienceRail({
    super.key,
    required this.title,
    required this.experiences,
    this.tone = .curated,
  });

  final String title;
  final List<ExperienceSummary> experiences;
  final ExperienceCardTone tone;

  @override
  Widget build(BuildContext context) {
    final featured = tone == .featured;
    final width = featured
        ? (MediaQuery.sizeOf(context).width * 0.78).clamp(240.0, 320.0)
        : 232.0;

    return Column(
      crossAxisAlignment: .start,
      children: [
        Padding(
          padding: const .symmetric(horizontal: AppSpacing.md),
          child: Semantics(
            header: true,
            child: Text(
              title,
              style: Theme.of(context).textTheme.headlineMedium,
            ),
          ),
        ),
        const SizedBox(height: AppSpacing.sm),
        SizedBox(
          height:
              (featured ? 148 : 104) +
              152 * MediaQuery.textScalerOf(context).scale(1),
          child: ListView.separated(
            scrollDirection: .horizontal,
            padding: const .symmetric(horizontal: AppSpacing.md),
            itemCount: experiences.length,
            separatorBuilder: (_, _) => const SizedBox(width: AppSpacing.sm),
            itemBuilder: (_, i) => SizedBox(
              width: width,
              child: ExperienceCard(experience: experiences[i], tone: tone),
            ),
          ),
        ),
      ],
    );
  }
}

class HomeSkeleton extends StatelessWidget {
  const HomeSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const .all(AppSpacing.md),
      child: Column(
        crossAxisAlignment: .start,
        children: [
          const AppSkeleton(width: 180, height: 24),
          const SizedBox(height: AppSpacing.sm),
          Row(
            children: [
              for (var i = 0; i < 2; i++) ...[
                if (i > 0) const SizedBox(width: AppSpacing.sm),
                const Expanded(
                  child: AppSkeleton(height: 220, borderRadius: AppRadius.lg),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }
}

class HomeMessage extends StatelessWidget {
  const HomeMessage({
    super.key,
    required this.icon,
    required this.title,
    required this.body,
    this.actionLabel,
    this.onAction,
  });

  final IconData icon;
  final String title;
  final String body;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final text = Theme.of(context).textTheme;
    return Padding(
      padding: const .all(AppSpacing.xl),
      child: Column(
        children: [
          DecoratedBox(
            decoration: BoxDecoration(
              color: scheme.secondaryContainer,
              shape: .circle,
            ),
            child: Padding(
              padding: const .all(AppSpacing.md),
              child: Icon(icon, size: 32, color: scheme.onSecondaryContainer),
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          Text(title, textAlign: .center, style: text.headlineMedium),
          const SizedBox(height: AppSpacing.xs),
          Text(
            body,
            textAlign: .center,
            style: text.bodyMedium?.copyWith(
              color: context.appColors.secondaryText,
            ),
          ),
          if (actionLabel != null) ...[
            const SizedBox(height: AppSpacing.lg),
            AppButton(label: actionLabel!, onPressed: onAction),
          ],
        ],
      ),
    );
  }
}

import 'package:design_system/design_system.dart';
import 'package:material_ui/material_ui.dart';

import '../../domain/home_feed.dart';
import 'tatreez_motif.dart';

enum ExperienceCardTone { featured, curated }

class ExperienceCard extends StatelessWidget {
  const ExperienceCard({
    super.key,
    required this.experience,
    this.tone = .curated,
  });

  final ExperienceSummary experience;
  final ExperienceCardTone tone;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final text = Theme.of(context).textTheme;
    final colors = context.appColors;
    final featured = tone == .featured;
    final cover = featured
        ? scheme.tertiaryContainer
        : scheme.secondaryContainer;
    final onCover = featured
        ? scheme.onTertiaryContainer
        : scheme.onSecondaryContainer;

    return AppCard(
      type: .outlined,
      padding: .zero,
      child: Column(
        crossAxisAlignment: .start,
        children: [
          Container(
            height: featured ? 148 : 104,
            color: cover,
            child: TatreezMotif(
              color: onCover.withValues(alpha: 0.2),
              stitch: featured ? 5 : 4,
              rows: null,
            ),
          ),
          Expanded(
            child: Padding(
              padding: const .all(AppSpacing.md),
              child: Column(
                crossAxisAlignment: .start,
                children: [
                  Text(
                    experience.title,
                    maxLines: 2,
                    overflow: .ellipsis,
                    style: text.titleLarge,
                  ),
                  const SizedBox(height: AppSpacing.xxs),
                  Text(
                    experience.providerName,
                    maxLines: 1,
                    overflow: .ellipsis,
                    style: text.bodySmall?.copyWith(
                      color: colors.secondaryText,
                    ),
                  ),
                  const Spacer(),
                  Row(
                    children: [
                      Icon(
                        Icons.place_outlined,
                        size: 16,
                        color: colors.secondaryText,
                      ),
                      const SizedBox(width: AppSpacing.xxs),
                      Expanded(
                        child: Text(
                          experience.areaName,
                          maxLines: 1,
                          overflow: .ellipsis,
                          style: text.bodySmall?.copyWith(
                            color: colors.secondaryText,
                          ),
                        ),
                      ),
                      if (experience.priceLabel != null)
                        Padding(
                          padding: const EdgeInsetsDirectional.only(
                            start: AppSpacing.xs,
                          ),
                          child: Text(
                            experience.priceLabel!,
                            style: text.labelLarge?.copyWith(
                              color: scheme.primary,
                            ),
                          ),
                        ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

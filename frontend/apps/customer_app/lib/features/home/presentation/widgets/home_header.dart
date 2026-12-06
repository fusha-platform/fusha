import 'package:design_system/design_system.dart';
import 'package:material_ui/material_ui.dart';

import '../../../../generated/l10n.dart';
import 'tatreez_motif.dart';

class HomeHeader extends StatelessWidget {
  const HomeHeader({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final scheme = Theme.of(context).colorScheme;
    final text = Theme.of(context).textTheme;
    final onPrimary = scheme.onPrimary;

    return DecoratedBox(
      decoration: BoxDecoration(
        color: scheme.primary,
        borderRadius: const .vertical(bottom: .circular(AppRadius.xxl)),
      ),
      child: ClipRRect(
        borderRadius: const .vertical(bottom: .circular(AppRadius.xxl)),
        child: Stack(
          children: [
            SafeArea(
              bottom: false,
              child: Padding(
                padding: const EdgeInsetsDirectional.fromSTEB(
                  AppSpacing.md,
                  AppSpacing.sm,
                  AppSpacing.md,
                  AppSpacing.none,
                ),
                child: Column(
                  crossAxisAlignment: .start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            l10n.appTitle,
                            style: text.headlineMedium?.copyWith(
                              color: onPrimary,
                            ),
                          ),
                        ),
                        Flexible(
                          child: _LocationPill(label: l10n.homeLocation),
                        ),
                      ],
                    ),
                    const SizedBox(height: AppSpacing.xl),
                    Text(
                      l10n.homeWelcome,
                      style: text.displaySmall?.copyWith(color: onPrimary),
                    ),
                    const SizedBox(height: AppSpacing.xs),
                    Text(
                      l10n.homeDescription,
                      style: text.bodyMedium?.copyWith(
                        color: onPrimary.withValues(alpha: 0.88),
                      ),
                    ),
                    const SizedBox(height: AppSpacing.lg),
                    DecoratedBox(
                      decoration: BoxDecoration(
                        color: context.appColors.surface,
                        borderRadius: .circular(AppRadius.md),
                      ),
                      child: AppSearchField(hintText: l10n.homeSearchHint),
                    ),
                    const SizedBox(height: AppSpacing.lg),
                    TatreezMotif(
                      color: scheme.tertiaryContainer.withValues(alpha: 0.7),
                      stitch: 3,
                    ),
                    const SizedBox(height: AppSpacing.md),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LocationPill extends StatelessWidget {
  const _LocationPill({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    final onPrimary = Theme.of(context).colorScheme.onPrimary;
    return DecoratedBox(
      decoration: BoxDecoration(
        color: onPrimary.withValues(alpha: 0.14),
        borderRadius: .circular(AppRadius.full),
      ),
      child: Padding(
        padding: const .symmetric(
          horizontal: AppSpacing.sm,
          vertical: AppSpacing.xs,
        ),
        child: Row(
          mainAxisSize: .min,
          children: [
            Icon(Icons.location_on_outlined, size: 18, color: onPrimary),
            const SizedBox(width: AppSpacing.xxs),
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: .ellipsis,
                style: Theme.of(
                  context,
                ).textTheme.labelLarge?.copyWith(color: onPrimary),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

import 'package:material_ui/material_ui.dart';
import 'package:picasso/models/text_styles.dart';
import 'package:picasso/models/theme_extension.dart';
import 'package:picasso/widgets/common/horizontal_scroll_arrows.dart';

/// A capped horizontal preview row: shows at most [limit] items, appends a
/// "show more" card when there are extras, and pages with the same arrows as
/// [HorizontalScrollArrows].
///
/// The row is a *preview*, not a list — it never grows past [limit] no matter
/// how many items arrive, so the full set stays behind [onShowMore] (a filter
/// page, a directory, …) where it can be searched and paginated properly.
///
/// [showMoreLabel] is passed in rather than translated here so picasso stays
/// free of app translations.
///
/// ```dart
/// HorizontalShowMoreList<AssemblyProtestModel>(
///   height: 220,
///   items: protests,
///   limit: 5,
///   showMoreLabel: JaywalkL10n.current.showMore,
///   onShowMore: _openAll,
///   itemBuilder: (context, protest, _) => UpcomingAssemblyCard(protest: protest),
/// )
/// ```
class HorizontalShowMoreList<T> extends StatelessWidget {
  /// The full set. Only the first [limit] are ever built.
  final List<T> items;

  final Widget Function(BuildContext context, T item, int index) itemBuilder;

  /// How many items show before the row hands off to [onShowMore]. Required so
  /// each row states its own cap — there is no sensible default across screens.
  final int limit;

  /// Opens the full set. When null the show-more card is never appended, so the
  /// row silently caps at [limit].
  final VoidCallback? onShowMore;

  /// Label on the default show-more card. Required unless [onShowMore] is null
  /// or [showMoreBuilder] replaces the card entirely.
  final String? showMoreLabel;

  /// Replaces the default show-more card.
  final WidgetBuilder? showMoreBuilder;

  /// Shown in place of the row when [items] is empty.
  final Widget? emptyState;

  /// Fixed row height. Leave null to size the row to its tallest item, which
  /// keeps a row of short cards from leaving dead space under them — at the
  /// cost of laziness, since intrinsic sizing has to build all [limit] items.
  final double? height;

  /// Width of the default show-more card.
  final double showMoreCardWidth;

  final double itemSpacing;
  final EdgeInsetsGeometry padding;

  /// Forwarded to [HorizontalScrollArrows].
  final bool showArrows;
  final double arrowEdgeInset;

  const HorizontalShowMoreList({
    super.key,
    required this.items,
    required this.itemBuilder,
    required this.limit,
    this.height,
    this.onShowMore,
    this.showMoreLabel,
    this.showMoreBuilder,
    this.emptyState,
    this.showMoreCardWidth = 140,
    this.itemSpacing = 20,
    this.padding = const EdgeInsets.symmetric(horizontal: 20),
    this.showArrows = true,
    this.arrowEdgeInset = 5,
  });

  List<T> get _visibleItems => items.take(limit).toList();

  bool get _hasMore => items.length > limit && (onShowMore != null || showMoreBuilder != null);

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) {
      return SizedBox(
        height: height,
        child: emptyState == null ? null : Center(child: emptyState),
      );
    }

    final visible = _visibleItems;
    final hasMore = _hasMore;
    final rowHeight = height;

    // Intrinsic mode can't use a ListView — lazy lists have no intrinsic
    // dimensions — so it lays the same children out in a Row instead.
    if (rowHeight == null) {
      return IntrinsicHeight(
        child: HorizontalScrollArrows(
          showArrows: showArrows,
          edgeInset: arrowEdgeInset,
          builder: (context, controller) => SingleChildScrollView(
            controller: controller,
            scrollDirection: Axis.horizontal,
            padding: padding,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (var i = 0; i < visible.length; i++) ...[
                  if (i > 0) SizedBox(width: itemSpacing),
                  itemBuilder(context, visible[i], i),
                ],
                if (hasMore) ...[
                  SizedBox(width: itemSpacing),
                  _buildShowMore(context),
                ],
              ],
            ),
          ),
        ),
      );
    }

    return SizedBox(
      height: rowHeight,
      child: HorizontalScrollArrows(
        showArrows: showArrows,
        edgeInset: arrowEdgeInset,
        builder: (context, controller) => ListView.separated(
          controller: controller,
          scrollDirection: Axis.horizontal,
          padding: padding,
          itemCount: visible.length + (hasMore ? 1 : 0),
          separatorBuilder: (_, __) => SizedBox(width: itemSpacing),
          itemBuilder: (context, index) {
            if (index == visible.length) return _buildShowMore(context);
            return itemBuilder(context, visible[index], index);
          },
        ),
      ),
    );
  }

  Widget _buildShowMore(BuildContext context) {
    return showMoreBuilder?.call(context) ??
        ShowMoreCard(
          label: showMoreLabel ?? '',
          width: showMoreCardWidth,
          onPressed: onShowMore!,
        );
  }
}

class ShowMoreCard extends StatelessWidget {
  final String label;
  final VoidCallback onPressed;
  final double width;

  const ShowMoreCard({
    super.key,
    required this.label,
    required this.onPressed,
    this.width = 140,
  });

  @override
  Widget build(BuildContext context) {
    final accent = context.t.customerColor;

    return Semantics(
      button: true,
      label: label,
      child: SizedBox(
        width: width,
        child: Material(
          color: accent.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(22),
          child: InkWell(
            borderRadius: BorderRadius.circular(22),
            onTap: onPressed,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                spacing: 10,
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: accent.withValues(alpha: 0.14),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(Icons.arrow_forward_rounded, color: accent),
                  ),
                  Text(
                    label,
                    textAlign: TextAlign.center,
                    style: t8w700.copyWith(color: accent),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

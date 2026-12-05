import 'package:material_ui/material_ui.dart';
import 'shimmer_builder.dart';

class ShimmerListTile extends StatelessWidget {
  final double? leadingSize;
  final double? titleHeight;
  final double? subtitleHeight;
  final Color baseColor;
  final Color highlightColor;

  const ShimmerListTile({
    super.key,
    this.leadingSize,
    this.titleHeight,
    this.subtitleHeight,
    this.baseColor = const Color(0xFF1a1b75),
    this.highlightColor = const Color(0xFFa8b8d3),
  });

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: ShimmerBuilder.square(
        size: leadingSize ?? 50.0,
        baseColor: baseColor,
        highlightColor: highlightColor,
      ),
      title: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          ShimmerBuilder(
            radius: 4,
            height: titleHeight ?? 20.0,
            width: 220,
            baseColor: baseColor,
            highlightColor: highlightColor,
          ),
          const SizedBox()
        ],
      ),
      subtitle: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SizedBox(
            height: 10,
          ),
          ShimmerBuilder(
            radius: 4,
            height: titleHeight ?? 20.0,
            width: 120,
            baseColor: baseColor,
            highlightColor: highlightColor,
          ),
        ],
      ),
    );
  }
}

class ListBoxShimmer extends StatelessWidget {
  final double? separatorHeight;
  final double? shimmerWidth;
  final double? shimmerHeight;
  final double? radius;
  final Color baseColor;
  final Color highlightColor;
  final int? itemCount;
  final EdgeInsetsGeometry? padding;

  const ListBoxShimmer({
    super.key,
    this.separatorHeight,
    this.shimmerWidth,
    this.shimmerHeight,
    this.radius = 8,
    this.baseColor = const Color(0xFF1a1b75),
    this.highlightColor = const Color(0xFFa8b8d3),
    this.itemCount,
    this.padding,
  });

  @override
  Widget build(BuildContext context) {
    return ListView.separated(
      padding: const EdgeInsets.symmetric(
        horizontal: 20,
        vertical: 10,
      ),
      shrinkWrap: true,
      itemCount: itemCount ?? 10,
      separatorBuilder: (context, index) => SizedBox(
        height: separatorHeight ?? 10,
      ),
      itemBuilder: (context, index) => ShimmerBuilder(
        width: shimmerWidth,
        height: shimmerHeight,
        baseColor: baseColor,
        highlightColor: highlightColor,
        radius: radius,
      ),
    );
  }
}

class ListFromShimmerListTile extends StatelessWidget {
  const ListFromShimmerListTile({super.key});

  @override
  Widget build(BuildContext context) {
    return ListView.separated(
      itemCount: 10,
      shrinkWrap: true,
      padding: const EdgeInsets.all(10),
      separatorBuilder: (context, index) => const SizedBox(
        height: 10,
      ),
      itemBuilder: (context, index) => const ShimmerListTile(),
    );
  }
}

class ShimmerCircleList extends StatelessWidget {
  final int itemCount;
  final double size;
  final EdgeInsetsGeometry padding;
  final Color baseColor;
  final Color highlightColor;

  const ShimmerCircleList({
    super.key,
    this.itemCount = 6,
    this.size = 40,
    this.padding = const EdgeInsets.symmetric(horizontal: 20),
    this.baseColor = const Color(0xFF1a1b75),
    this.highlightColor = const Color(0xFFa8b8d3),
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: size + 10,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: padding,
        itemCount: itemCount,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (_, index) {
          return ShimmerBuilder.circle(
            size: size,
            baseColor: baseColor,
            highlightColor: highlightColor,
          );
        },
      ),
    );
  }
}

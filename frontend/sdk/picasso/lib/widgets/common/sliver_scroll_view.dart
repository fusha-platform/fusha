import 'package:material_ui/material_ui.dart';

class SliverScrollView extends StatelessWidget {
  final double itemHeight, itemsSeparatorHeight, extraHeight;
  final int itemsCount;
  final Widget header, content;
  final Widget? subHeader;
  final EdgeInsets padding;

  const SliverScrollView({
    super.key,
    required this.header,
    this.subHeader,
    required this.content,
    this.padding = EdgeInsets.zero,
    required this.itemHeight,
    required this.itemsCount,
    this.itemsSeparatorHeight = 0,
    this.extraHeight = 0,
  });

  @override
  Widget build(BuildContext context) {
    final double totalDetailsItemsHeight = itemsCount * itemHeight;
    final double totalSeparatorItemsHeight = (itemsCount - 1) * itemsSeparatorHeight;

    final double sliverAppBarExpandedHeight = totalDetailsItemsHeight + totalSeparatorItemsHeight + extraHeight;

    return NestedScrollView(
      headerSliverBuilder: (BuildContext context, bool innerBoxIsScrolled) {
        return <Widget>[
          SliverOverlapAbsorber(
            handle: NestedScrollView.sliverOverlapAbsorberHandleFor(context),
            sliver: SliverAppBar(
              floating: true,
              automaticallyImplyLeading: false,
              expandedHeight: sliverAppBarExpandedHeight,
              flexibleSpace: FlexibleSpaceBar(
                background: Padding(
                  padding: padding,
                  child: header,
                ),
              ),
            ),
          ),
          if (subHeader != null)
            SliverToBoxAdapter(
              child: Padding(
                padding: padding,
                child: subHeader,
              ),
            ),
        ];
      },
      body: Builder(
        builder: (BuildContext context) {
          return CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: Padding(
                  padding: padding,
                  child: content,
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

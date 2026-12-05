import 'package:material_ui/material_ui.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';

class PaginationList extends StatefulWidget {
  final void Function(int page) getMore;
  final bool hasMorePages;
  final Widget child;
  final ScrollController scrollController;
  final int page;

  const PaginationList({
    super.key,
    required this.getMore,
    required this.hasMorePages,
    required this.child,
    required this.page,
    required this.scrollController,
  });

  @override
  PaginationListState createState() => PaginationListState();
}

class PaginationListState extends State<PaginationList> {
  bool lock = false;

  void _scrollListener() {
    final maxExtent = widget.scrollController.position.maxScrollExtent;
    final currentExtent = widget.scrollController.position.pixels;
    final twoThirdsExtent = maxExtent * 2 / 3;
    lock = false;
    if (widget.hasMorePages && currentExtent >= twoThirdsExtent) {
      // Trigger getMore function when user reaches 2/3 of the max extent
      lock = true;
      widget.getMore(widget.page + 1);
    }
  }

  @override
  void initState() {
    super.initState();
    widget.scrollController.addListener(_scrollListener);
  }

  @override
  void dispose() {
    widget.scrollController.removeListener(_scrollListener);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return NotificationListener<ScrollEndNotification>(
      onNotification: (notification) {
        if (notification.metrics.extentAfter == 0) {
          _scrollListener();
        }
        return false;
      },
      child: ListView(
        controller: widget.scrollController,
        children: [
          widget.child,
          if (widget.hasMorePages && lock)
            SizedBox(
              height: 50,
              child: Align(
                alignment: Alignment.center,
                child: CircularProgressIndicator(
                  strokeWidth: 3,
                  color: sl<Config>().theme!.customerColor,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

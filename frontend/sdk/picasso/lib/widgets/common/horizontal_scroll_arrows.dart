import 'package:material_ui/material_ui.dart';
import 'package:picasso/models/theme_extension.dart';

/// Overlays paging arrows on a horizontally scrolling child (a `ListView`,
/// `SingleChildScrollView`, …) built by [builder].
///
/// Each arrow slides the viewport by [slideFraction] of its own width and fades
/// itself out once that edge is reached, so a row that fits entirely on screen
/// shows no arrows at all. Scroll extents — not item counts — drive visibility,
/// which means the arrows also react to content that grows or shrinks after the
/// first layout (filtering, late-arriving data) without the caller poking them.
///
/// The child must be laid out by a bounded parent: the arrows are positioned
/// against the stack, and only [builder]'s widget gives that stack its size.
///
/// ```dart
/// SizedBox(
///   height: 220,
///   child: HorizontalScrollArrows(
///     builder: (context, controller) => ListView.separated(
///       controller: controller,
///       scrollDirection: Axis.horizontal,
///       ...
///     ),
///   ),
/// )
/// ```
class HorizontalScrollArrows extends StatefulWidget {
  /// Builds the scrollable. The passed controller **must** be attached to it,
  /// otherwise the arrows never appear.
  final Widget Function(BuildContext context, ScrollController controller) builder;

  /// Controller to drive. When null the widget creates and owns one.
  final ScrollController? controller;

  /// Portion of the viewport width one arrow tap travels.
  final double slideFraction;

  /// Distance between an arrow and its edge of the child.
  final double edgeInset;

  /// Diameter of the circular arrow button.
  final double arrowSize;

  final double iconSize;

  /// Defaults to a translucent [PicassoTheme.superBlack] circle.
  final Color? backgroundColor;

  /// Defaults to [PicassoTheme.superWhite].
  final Color? iconColor;

  /// Icons for the two directions, in reading order — [backIcon] points at the
  /// start of the list. Both are mirrored automatically under RTL.
  final IconData backIcon;
  final IconData forwardIcon;

  final Duration slideDuration;
  final Curve slideCurve;

  /// Fade applied when an arrow appears or disappears.
  final Duration fadeDuration;

  /// Set false to keep the paging behaviour available programmatically while
  /// hiding the buttons (e.g. on pointer-less layouts).
  final bool showArrows;

  final Clip clipBehavior;

  final String? backSemanticLabel;
  final String? forwardSemanticLabel;

  const HorizontalScrollArrows({
    super.key,
    required this.builder,
    this.controller,
    this.slideFraction = 1,
    this.edgeInset = 5,
    this.arrowSize = 32,
    this.iconSize = 20,
    this.backgroundColor,
    this.iconColor,
    this.backIcon = Icons.chevron_left,
    this.forwardIcon = Icons.chevron_right,
    this.slideDuration = const Duration(milliseconds: 300),
    this.slideCurve = Curves.easeOutCubic,
    this.fadeDuration = const Duration(milliseconds: 200),
    this.showArrows = true,
    this.clipBehavior = Clip.hardEdge,
    this.backSemanticLabel,
    this.forwardSemanticLabel,
  });

  @override
  State<HorizontalScrollArrows> createState() => _HorizontalScrollArrowsState();
}

class _HorizontalScrollArrowsState extends State<HorizontalScrollArrows> {
  /// Slack around the edges so a sub-pixel resting offset doesn't leave a dead
  /// arrow showing.
  static const double _edgeTolerance = 1;

  late ScrollController _controller;
  bool _ownsController = false;

  bool _canScrollBack = false;
  bool _canScrollForward = false;

  @override
  void initState() {
    super.initState();
    _attachController(widget.controller);
  }

  @override
  void didUpdateWidget(covariant HorizontalScrollArrows oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.controller != oldWidget.controller) {
      _detachController();
      _attachController(widget.controller);
    }
  }

  @override
  void dispose() {
    _detachController();
    super.dispose();
  }

  void _attachController(ScrollController? controller) {
    _ownsController = controller == null;
    _controller = controller ?? ScrollController();
    _controller.addListener(_updateArrowsVisibility);
    WidgetsBinding.instance.addPostFrameCallback(
      (_) => _updateArrowsVisibility(),
    );
  }

  void _detachController() {
    _controller.removeListener(_updateArrowsVisibility);
    if (_ownsController) _controller.dispose();
  }

  void _updateArrowsVisibility() {
    if (!mounted || !_controller.hasClients) return;
    final position = _controller.position;
    final canScrollBack = position.pixels > position.minScrollExtent + _edgeTolerance;
    final canScrollForward = position.pixels < position.maxScrollExtent - _edgeTolerance;
    if (canScrollBack != _canScrollBack || canScrollForward != _canScrollForward) {
      setState(
        () {
          _canScrollBack = canScrollBack;
          _canScrollForward = canScrollForward;
        },
      );
    }
  }

  void _scrollBySlide(bool forward) {
    if (!_controller.hasClients) return;
    final position = _controller.position;
    final slideExtent = position.viewportDimension * widget.slideFraction;
    final target = (position.pixels + (forward ? slideExtent : -slideExtent)).clamp(
      position.minScrollExtent,
      position.maxScrollExtent,
    );
    _controller.animateTo(
      target,
      duration: widget.slideDuration,
      curve: widget.slideCurve,
    );
  }

  Widget _buildArrowButton({
    required bool visible,
    required bool isBack,
  }) {
    // The edge is directional and the glyph mirrors itself under RTL, so the
    // icon must not be swapped here too or it ends up pointing the wrong way.
    final icon = isBack ? widget.backIcon : widget.forwardIcon;

    return PositionedDirectional(
      start: isBack ? widget.edgeInset : null,
      end: isBack ? null : widget.edgeInset,
      top: 0,
      bottom: 0,
      child: IgnorePointer(
        ignoring: !visible,
        child: AnimatedOpacity(
          opacity: visible ? 1 : 0,
          duration: widget.fadeDuration,
          child: Center(
            child: Semantics(
              button: true,
              label: isBack ? widget.backSemanticLabel : widget.forwardSemanticLabel,
              child: Material(
                color: widget.backgroundColor ?? context.t.superBlack.withValues(alpha: 0.5),
                shape: const CircleBorder(),
                child: InkWell(
                  customBorder: const CircleBorder(),
                  onTap: () => _scrollBySlide(!isBack),
                  child: SizedBox(
                    width: widget.arrowSize,
                    height: widget.arrowSize,
                    child: Icon(
                      icon,
                      color: widget.iconColor ?? context.t.superWhite,
                      size: widget.iconSize,
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final child = widget.builder(context, _controller);
    if (!widget.showArrows) return child;

    return NotificationListener<ScrollMetricsNotification>(
      // Fires when the content resizes without anyone scrolling — the arrows
      // have to re-evaluate off the new extents.
      onNotification: (_) {
        WidgetsBinding.instance.addPostFrameCallback(
          (_) => _updateArrowsVisibility(),
        );
        return false;
      },
      child: Stack(
        clipBehavior: widget.clipBehavior,
        children: [
          child,
          _buildArrowButton(visible: _canScrollBack, isBack: true),
          _buildArrowButton(visible: _canScrollForward, isBack: false),
        ],
      ),
    );
  }
}

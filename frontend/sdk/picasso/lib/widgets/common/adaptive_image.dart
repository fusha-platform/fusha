import 'dart:ui' as ui;

import 'package:extended_image/extended_image.dart';
import 'package:material_ui/material_ui.dart';
import 'package:picasso/widgets/common/flux_image.dart';

/// Paints [image] whole inside whatever box it is handed: the image is fitted
/// with [BoxFit.contain] so nothing is ever cropped, and the bands left over —
/// the sides of a portrait shot in a landscape frame, or vice versa — are
/// filled with a blurred, zoomed copy of the same image so they read as a soft
/// wash of its own colors instead of dead space.
///
/// Use this where the frame has to keep a fixed size, such as a card in a
/// horizontal row or a grid tile. Where the frame is free to follow the image,
/// prefer [AdaptiveFluxImage].
class FluxImageFill extends StatelessWidget {
  final String? image;

  /// Blur applied to the backdrop copy. Large enough that no detail survives —
  /// the backdrop should read as color, never as a second picture.
  final double blurSigma;

  /// Darkens the backdrop so the sharp copy in front separates from it.
  final double backdropDim;

  const FluxImageFill({
    super.key,
    required this.image,
    this.blurSigma = 22,
    this.backdropDim = 0.12,
  });

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.expand,
      children: [
        ClipRect(
          child: ImageFiltered(
            imageFilter: ui.ImageFilter.blur(
              sigmaX: blurSigma,
              sigmaY: blurSigma,
              tileMode: TileMode.decal,
            ),
            // Overscanned so the blur's own fading edge falls outside the clip
            // rather than showing as a pale halo along the frame.
            child: Transform.scale(
              scale: 1.15,
              child: FluxImage(image: image, fit: BoxFit.cover),
            ),
          ),
        ),
        if (backdropDim > 0) ColoredBox(color: Colors.black.withValues(alpha: backdropDim)),
        FluxImage(image: image, fit: BoxFit.contain),
      ],
    );
  }
}

/// Shows [image] at its own aspect ratio, so a portrait and a landscape upload
/// are both seen in full, clamped to [minAspectRatio]..[maxAspectRatio] so an
/// extreme panorama or a very tall shot cannot take over the layout. Inside the
/// clamp the frame matches the image exactly; outside it the remainder is
/// filled the same way [FluxImageFill] does.
class AdaptiveFluxImage extends StatefulWidget {
  final String? image;

  /// Tallest frame allowed, as width / height. Defaults to 3:4.
  final double minAspectRatio;

  /// Widest frame allowed, as width / height. Defaults to 16:9.
  final double maxAspectRatio;

  /// Held until the image's own dimensions are known, and kept for sources
  /// that have no intrinsic pixel size to read (SVG) or that fail to load.
  final double initialAspectRatio;

  final BorderRadius? borderRadius;
  final double blurSigma;

  const AdaptiveFluxImage({
    super.key,
    required this.image,
    this.minAspectRatio = 3 / 4,
    this.maxAspectRatio = 16 / 9,
    this.initialAspectRatio = 16 / 9,
    this.borderRadius,
    this.blurSigma = 22,
  });

  @override
  State<AdaptiveFluxImage> createState() => _AdaptiveFluxImageState();
}

class _AdaptiveFluxImageState extends State<AdaptiveFluxImage> {
  ImageStream? _stream;
  ImageStreamListener? _listener;
  double? _ratio;

  @override
  void initState() {
    super.initState();
    _resolveRatio();
  }

  @override
  void didUpdateWidget(covariant AdaptiveFluxImage oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.image != widget.image) {
      _ratio = null;
      _resolveRatio();
    }
  }

  @override
  void dispose() {
    _detach();
    super.dispose();
  }

  void _detach() {
    final stream = _stream;
    final listener = _listener;
    if (stream != null && listener != null) stream.removeListener(listener);
    _stream = null;
    _listener = null;
  }

  /// Deliberately the same provider [FluxImage] paints with, so reading the
  /// dimensions hits the shared cache instead of fetching the bytes twice.
  ImageProvider? _provider() {
    final url = widget.image?.trim();
    if (url == null || url.isEmpty) return null;
    // An SVG has no intrinsic pixel size to read.
    if (url.split('?').first.toLowerCase().endsWith('.svg')) return null;
    if (url.contains('http')) return ExtendedNetworkImageProvider(url);
    return AssetImage(url);
  }

  void _resolveRatio() {
    _detach();
    final provider = _provider();
    if (provider == null) return;

    final stream = provider.resolve(ImageConfiguration.empty);
    final listener = ImageStreamListener(
      (info, _) {
        final ratio = info.image.width / info.image.height;
        info.dispose();
        if (!mounted || !ratio.isFinite || ratio <= 0) return;
        if (_ratio == ratio) return;
        setState(() => _ratio = ratio);
      },
      // A failed load already renders FluxImage's own fallback; the frame just
      // keeps its initial ratio.
      onError: (_, __) {},
    );
    // A cached image calls back synchronously from here, which is why the
    // listener is held only after the stream is in hand.
    stream.addListener(listener);
    _stream = stream;
    _listener = listener;
  }

  @override
  Widget build(BuildContext context) {
    final resolved = _ratio;
    final ratio = (resolved ?? widget.initialAspectRatio).clamp(
      widget.minAspectRatio,
      widget.maxAspectRatio,
    );
    // Once the frame matches the image, contain fills it exactly and the
    // backdrop could never be seen — so skip painting it, and use cover to
    // avoid a sub-pixel seam at the edges.
    final isExact = resolved != null && (resolved - ratio).abs() < 0.001;

    return ClipRRect(
      borderRadius: widget.borderRadius ?? BorderRadius.zero,
      // The ratio lands a frame or two after layout on a cold cache; animating
      // the change keeps that from reading as a jump.
      child: AnimatedSize(
        duration: const Duration(milliseconds: 180),
        curve: Curves.easeOut,
        alignment: Alignment.topCenter,
        child: AspectRatio(
          aspectRatio: ratio,
          child: isExact
              ? FluxImage(image: widget.image, fit: BoxFit.cover)
              : FluxImageFill(image: widget.image, blurSigma: widget.blurSigma),
        ),
      ),
    );
  }
}

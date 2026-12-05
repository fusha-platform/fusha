import 'dart:math' as math;

import 'package:extended_image/extended_image.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_svg/flutter_svg.dart';

class FluxImage extends StatelessWidget {
  final String? image;
  final double? width;
  final double? height;
  final BoxFit? fit;
  final Color? color;
  final String? package;

  /// Mirrors SVG and local images in RTL. Keep it for directional icons
  /// (arrows, chevrons); turn it off for mascots, logos and artwork.
  final bool matchTextDirection;

  const FluxImage({
    super.key,
    required this.image,
    this.width,
    this.height,
    this.fit,
    this.color,
    this.package,
    this.matchTextDirection = true,
  });

  @override
  Widget build(BuildContext context) {
    if (image?.isEmpty ?? true) {
      return errorImage();
    }

    bool isSvgImage = image?.split('?').first.toLowerCase().endsWith('.svg') ?? false;
    bool isLocalAsset = !image!.contains('http');

    if (isLocalAsset) {
      return FutureBuilder(
        future: rootBundle.load(image!),
        builder: (_, snapshot) {
          String assetPath = image!;

          if (snapshot.hasError) {
            List<String> directories = image!.split('/');
            String file = directories.removeLast();
            assetPath = '${(directories..removeLast()).join('/')}/$file';

            return buildLocalImage(isSvgImage: isSvgImage, assetPath: assetPath);
          } else if (snapshot.hasData) {
            return buildLocalImage(isSvgImage: isSvgImage, assetPath: image!);
          } else {
            return const SizedBox();
          }
        },
      );
    }

    if (isSvgImage) {
      return SvgPicture.network(
        image!,
        width: width,
        height: height,
        fit: fit ?? BoxFit.contain,
        colorFilter: color != null ? ColorFilter.mode(color!, BlendMode.srcIn) : null,
        matchTextDirection: matchTextDirection,
        errorBuilder: (_, __, ___) => networkErrorImage(),
      );
    }

    return ExtendedImage.network(
      image!,
      width: width,
      height: height,
      fit: fit,
      color: color,
      cacheWidth: _decodeWidth(context),
      loadStateChanged: (state) {
        try {
          switch (state.extendedImageLoadState) {
            case LoadState.completed:
              return state.completedWidget;
            case LoadState.loading:
              return SizedBox(width: width, height: height);
            case LoadState.failed:
              // Server may serve SVG bytes with a non-SVG URL extension
              return SvgPicture.network(
                image!,
                width: width,
                height: height,
                fit: fit ?? BoxFit.contain,
                colorFilter: color != null ? ColorFilter.mode(color!, BlendMode.srcIn) : null,
                placeholderBuilder: (_) => networkErrorImage(),
                // Without this, a failed retry throws into FlutterError
                // instead of showing the fallback image.
                errorBuilder: (_, __, ___) => networkErrorImage(),
              );
          }
        } catch (e) {
          return networkErrorImage();
        }
      },
    );
  }

  /// Uploads are often far larger than the fixed box showing them, and a
  /// full-resolution decode stays in memory. Capping only the width keeps the
  /// aspect ratio; 2× the longer side keeps a `cover` crop sharp up to 2:1.
  int? _decodeWidth(BuildContext context) {
    final w = width, h = height;
    final dpr = MediaQuery.maybeDevicePixelRatioOf(context);
    if (w == null || h == null || dpr == null || !w.isFinite || !h.isFinite || w <= 0 || h <= 0) return null;

    return (math.max(w, h) * dpr * 2).ceil();
  }

  Widget buildLocalImage({required bool isSvgImage, required String assetPath}) {
    if (isSvgImage) {
      return SvgPicture.asset(
        assetPath,
        width: width,
        height: height,
        fit: fit ?? BoxFit.contain,
        colorFilter: color != null ? ColorFilter.mode(color!, BlendMode.srcIn) : null,
        package: package,
        matchTextDirection: matchTextDirection,
      );
    }

    return Image.asset(
      assetPath,
      width: width,
      height: height,
      fit: fit,
      color: color,
      package: package,
      matchTextDirection: matchTextDirection,
    );
  }

  Widget errorImage() {
    return buildLocalImage(
      isSvgImage: false,
      assetPath: 'assets/images/error_screen_image.png',
    );
  }

  Widget networkErrorImage() {
    return buildLocalImage(
      isSvgImage: false,
      assetPath: 'assets/images/wafa_walking.png',
    );
  }
}

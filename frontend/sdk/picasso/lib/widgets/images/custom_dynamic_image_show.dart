import 'package:material_ui/material_ui.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/widgets/common/flux_image.dart';

import 'generic_image_builder.dart';

const double imageRadius = 8.0;

Widget imageItem({
  required dynamic image,
  required double imageDim,
  double? width,
  double? height,
}) {
  return Container(
    width: imageDim,
    clipBehavior: Clip.hardEdge,
    decoration: BoxDecoration(
      color: sl<Config>().theme!.grey7,
      borderRadius: BorderRadius.circular(imageRadius),
    ),
    child: (image is String)
        ? FluxImage(
            image: image,
            fit: BoxFit.cover,
            width: width,
            height: height,
          )
        : GenericImageBuilder(
            image: image,
            fit: BoxFit.cover,
            width: width,
            height: height,
          ),
  );
}

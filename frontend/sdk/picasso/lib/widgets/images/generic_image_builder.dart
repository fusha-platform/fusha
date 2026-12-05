import 'package:cross_file/cross_file.dart';
import 'package:material_ui/material_ui.dart';

import 'file_image_builder.dart';
import '../common/flux_image.dart';

class GenericImageBuilder extends StatelessWidget {
  final dynamic image;
  final BoxFit? fit;
  final double? width, height;

  const GenericImageBuilder({
    super.key,
    this.image,
    this.fit,
    this.width,
    this.height,
  });

  @override
  Widget build(BuildContext context) {
    return image is String
        ? FluxImage(
            image: image,
            fit: fit,
            width: width,
            height: height,
          )
        : FileImageBuilder(
            image: image as XFile,
            fit: fit,
            width: width,
            height: height,
          );
  }
}

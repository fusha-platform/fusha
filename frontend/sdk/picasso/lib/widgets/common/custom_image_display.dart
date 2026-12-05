import 'package:material_ui/material_ui.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/widgets/images/generic_image_builder.dart';

import '../../../di/injection_container.dart';

class CustomImageDisplay extends StatelessWidget {
  final dynamic image;

  const CustomImageDisplay({
    super.key,
    required this.image,
  });

  static const double deleteButtonDim = 16.0;
  static const double imageDim = 50.0;
  static const double imageTopMargin = 8.0;
  static const double imageRadius = 8.0;

  @override
  Widget build(BuildContext context) {
    return Material(
      type: MaterialType.transparency,
      borderRadius: BorderRadius.circular(12),
      child: SizedBox(
        height: 50,
        width: 50,
        child: imageItem(image),
      ),
    );
  }

  Widget imageItem(dynamic image) {
    return Container(
      width: imageDim,
      clipBehavior: Clip.hardEdge,
      decoration: BoxDecoration(
        color: sl<Config>().theme!.grey7,
        borderRadius: BorderRadius.circular(imageRadius),
      ),
      child: GenericImageBuilder(
        image: image,
        fit: BoxFit.cover,
      ),
    );
  }
}

import 'package:material_ui/material_ui.dart';
import 'package:picasso/models/config.dart';

import '../../../di/injection_container.dart';
import '../images/custom_dynamic_image_show.dart';

class CustomImagePreview extends StatelessWidget {
  final dynamic image;
  final VoidCallback onTap;
  final Function()? onDeleteTapped;
  final double? imageWidth;
  const CustomImagePreview({
    super.key,
    required this.image,
    required this.onTap,
    this.onDeleteTapped,
    this.imageWidth,
  });

  static const double deleteButtonDim = 24.0;
  static const double imageDim = 84.0;
  static const double imageTopMargin = 16.0;
  static const double imageRadius = 8.0;

  @override
  Widget build(BuildContext context) {
    bool isLTR = Directionality.of(context) == TextDirection.ltr;

    bool addHorizontalMargin = isLTR && onDeleteTapped != null;

    return SizedBox(
      height: (imageDim + imageTopMargin),
      width: imageWidth ?? 90,
      child: Stack(
        children: [
          Positioned.fill(
            top: 16,
            right: addHorizontalMargin ? 0 : 6,
            left: addHorizontalMargin ? 6 : 0,
            child: Material(
              type: MaterialType.transparency,
              borderRadius: BorderRadius.circular(12),
              child: InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: onTap,
                child: SizedBox(
                  height: 84,
                  width: 84,
                  child: imageItem(
                    image: image,
                    imageDim: imageDim,
                  ),
                ),
              ),
            ),
          ),
          if (onDeleteTapped != null)
            Positioned(
              top: 10,
              child: Material(
                color: sl<Config>().theme!.superWhite,
                shape: RoundedRectangleBorder(
                  side: BorderSide(color: sl<Config>().theme!.grey17),
                  borderRadius: BorderRadius.circular(deleteButtonDim / 2),
                ),
                child: InkWell(
                  borderRadius: BorderRadius.circular(deleteButtonDim / 2),
                  onTap: () {
                    if (onDeleteTapped != null) {
                      onDeleteTapped!();
                    }
                  },
                  child: SizedBox(
                    height: deleteButtonDim,
                    width: deleteButtonDim,
                    child: Center(
                      child: Icon(
                        Icons.close,
                        size: 14,
                        color: sl<Config>().theme!.superBlack,
                      ),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

import 'package:material_ui/material_ui.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/text_styles.dart';
import 'package:route_navigator/go_route_navigator.dart';
import '../images/custom_dynamic_image_show.dart';

class ImageGalleryPreview extends StatefulWidget {
  final List<dynamic> images;
  final int initialIndex;

  const ImageGalleryPreview({
    super.key,
    required this.images,
    this.initialIndex = 0,
  });

  static void show({
    required BuildContext context,
    required List<dynamic> images,
    int initialIndex = 0,
  }) {
    Navigator.of(context).push(
      PageRouteBuilder(
        pageBuilder: (context, animation, secondaryAnimation) => ImageGalleryPreview(
          images: images,
          initialIndex: initialIndex,
        ),
        transitionsBuilder: (context, animation, secondaryAnimation, child) {
          const begin = Offset(0.0, 1.0); // Slide from bottom
          const end = Offset.zero;
          const curve = Curves.easeInOut;

          var tween = Tween(begin: begin, end: end).chain(
            CurveTween(curve: curve),
          );

          return SlideTransition(
            position: animation.drive(tween),
            child: FadeTransition(
              opacity: animation,
              child: child,
            ),
          );
        },
        transitionDuration: const Duration(milliseconds: 300),
        reverseTransitionDuration: const Duration(milliseconds: 250),
      ),
    );
  }

  @override
  State<ImageGalleryPreview> createState() => _ImageGalleryPreviewState();
}

class _ImageGalleryPreviewState extends State<ImageGalleryPreview> {
  late PageController _pageController;
  late int _currentIndex;

  @override
  void initState() {
    super.initState();
    _currentIndex = widget.initialIndex;
    _pageController = PageController(initialPage: widget.initialIndex);
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: sl<Config>().theme!.superBlack,
        leading: InkWell(
          borderRadius: BorderRadius.circular(20),
          onTap: () {
            // Animate close with slight delay for visual feedback
            sl<GoRouteNavigator>().pop();
          },
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 150),
            child: SizedBox(
              height: 40,
              width: 40,
              child: TweenAnimationBuilder<double>(
                tween: Tween<double>(begin: 0.0, end: 1.0),
                duration: const Duration(milliseconds: 300),
                builder: (context, value, child) {
                  return Transform.scale(
                    scale: 0.8 + (0.2 * value),
                    child: Opacity(
                      opacity: value,
                      child: Icon(
                        Icons.arrow_back_ios_new_rounded,
                        color: sl<Config>().theme!.superWhite,
                        size: 30,
                      ),
                    ),
                  );
                },
              ),
            ),
          ),
        ),
        title: Text(
          '${_currentIndex + 1} / ${widget.images.length}',
          style: t6w500.copyWith(
            color: sl<Config>().theme!.superWhite,
          ),
        ),
        centerTitle: true,
      ),
      backgroundColor: sl<Config>().theme!.superBlack,
      body: Stack(
        children: [
          PageView.builder(
            controller: _pageController,
            onPageChanged: (index) {
              setState(
                () {
                  _currentIndex = index;
                },
              );
            },
            itemCount: widget.images.length,
            itemBuilder: (context, index) {
              return Center(
                child: InteractiveViewer(
                  minScale: 0.5,
                  maxScale: 3.0,
                  child: Container(
                    margin: const EdgeInsets.all(10),
                    child: imageItem(
                      image: widget.images[index],
                      imageDim: MediaQuery.of(context).size.width,
                      width: MediaQuery.of(context).size.width / 2,
                      height: MediaQuery.of(context).size.height / 2,
                    ),
                  ),
                ),
              );
            },
          ),

          // Page indicator dots (optional)
          if (widget.images.length > 1 && widget.images.length <= 10)
            Positioned(
              bottom: 120,
              left: 0,
              right: 0,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(
                  widget.images.length,
                  (index) => Container(
                    margin: const EdgeInsets.symmetric(horizontal: 4),
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: index == _currentIndex ? Colors.white : Colors.white54,
                    ),
                  ),
                ),
              ),
            ),

          /// Comment code is potinal

          // Bottom counter (alternative position) numbers like 1/3 ...etc
          // Positioned(
          //   bottom: 0,
          //   left: 0,
          //   right: 0,
          //   child: Container(
          //     padding: const EdgeInsets.only(bottom: 50, top: 20),
          //     child: Center(
          //       child: Text(
          //         '${_currentIndex + 1} / ${widget.images.length}',
          //         style: t7w500.copyWith(
          //           color: sl<Config>().theme!.superWhite,
          //         ),
          //       ),
          //     ),
          //   ),
          // ),

          // // Navigation arrows (optional)
          // if (widget.images.length > 1) ...[
          //   // Left arrow
          //   Positioned(
          //     left: 20,
          //     top: 0,
          //     bottom: 0,
          //     child: Center(
          //       child: Material(
          //         color: sl<Config>().theme!.superBlack.withValues(alpha: 0.54),
          //         borderRadius: BorderRadius.circular(20),
          //         child: InkWell(
          //           borderRadius: BorderRadius.circular(20),
          //           onTap: _currentIndex > 0 ? _previousImage : null,
          //           child: SizedBox(
          //             height: 40,
          //             width: 40,
          //             child: Icon(
          //               Icons.chevron_left,
          //               color: _currentIndex > 0 ? sl<Config>().theme!.superWhite : sl<Config>().theme!.grey1,
          //               size: 24,
          //             ),
          //           ),
          //         ),
          //       ),
          //     ),
          //   ),
          //   // Right arrow
          //   Positioned(
          //     right: 20,
          //     top: 0,
          //     bottom: 0,
          //     child: Center(
          //       child: Material(
          //         color: sl<Config>().theme!.superBlack.withValues(alpha: 0.54),
          //         borderRadius: BorderRadius.circular(20),
          //         child: InkWell(
          //           borderRadius: BorderRadius.circular(20),
          //           onTap: _currentIndex < widget.images.length - 1 ? _nextImage : null,
          //           child: SizedBox(
          //             height: 40,
          //             width: 40,
          //             child: Icon(
          //               Icons.chevron_right,
          //               color: _currentIndex < widget.images.length - 1 ? sl<Config>().theme!.superWhite : sl<Config>().theme!.grey1,
          //               size: 24,
          //             ),
          //           ),
          //         ),
          //       ),
          //     ),
          //   ),
          // ],
        ],
      ),
    );
  }

  // void _previousImage() {
  //   if (_currentIndex > 0) {
  //     _pageController.previousPage(
  //       duration: const Duration(milliseconds: 300),
  //       curve: Curves.easeInOut,
  //     );
  //   }
  // }

  // void _nextImage() {
  //   if (_currentIndex < widget.images.length - 1) {
  //     _pageController.nextPage(
  //       duration: const Duration(milliseconds: 300),
  //       curve: Curves.easeInOut,
  //     );
  //   }
  // }
}

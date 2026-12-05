import 'package:material_ui/material_ui.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/error_screen_args.dart';
import 'package:picasso/models/text_styles.dart';
import 'package:picasso/widgets/common/flux_image.dart';
import 'package:picasso/widgets/common/general_button.dart';

import '../../di/injection_container.dart';

class ErrorScreen extends StatelessWidget {
  final ErrorScreenArgs errorScreenArgs;

  const ErrorScreen({
    super.key,
    required this.errorScreenArgs,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(),
      body: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          FluxImage(
            image: errorScreenArgs.image,
            width: 200,
          ),
          const SizedBox(height: 15),
          Center(
            child: Text(
              errorScreenArgs.message ?? 'Error',
              style: t7w500,
              textAlign: TextAlign.center,
              softWrap: true,
              overflow: TextOverflow.fade,
            ),
          ),
          const SizedBox(height: 40),
          if (errorScreenArgs.onPressed != null)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 40),
              child: GeneralButton(
                bgColor: sl<Config>().theme!.customerColor,
                borderColor: Colors.transparent,
                elevation: 0,
                onPressed: errorScreenArgs.onPressed,
                child: Text(
                  errorScreenArgs.buttonTitle ?? '',
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 16,
                    color: sl<Config>().theme!.white1,
                  ),
                  textAlign: TextAlign.center,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

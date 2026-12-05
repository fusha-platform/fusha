import 'package:flutter/widgets.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:signature/signature.dart';

import '../../models/config.dart';

class CustomeSignature extends StatelessWidget {
  final SignatureController controller;
  final double? width;
  final double? height;
  final Color? backgroundColor;

  const CustomeSignature({
    super.key,
    required this.controller,
    this.height,
    this.width,
    this.backgroundColor,
  });

  @override
  Widget build(BuildContext context) {
    return Signature(
      controller: controller,
      width: width,
      height: height,
      backgroundColor: backgroundColor ?? sl<Config>().theme!.lightBlueSky.withValues(alpha: 0.06),
    );
  }
}

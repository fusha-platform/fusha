import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/exports.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/text_styles.dart';

import 'main_text_form_field.dart';

class OTPInput extends StatefulWidget {
  final int otpLength;
  final ValueChanged<String> onCompleted;
  final String keyboardActionsMainText;
  final String keyboardActionsLastText;

  const OTPInput({
    super.key,
    this.otpLength = 6,
    required this.onCompleted,
    required this.keyboardActionsMainText,
    required this.keyboardActionsLastText,
  });

  @override
  OTPInputState createState() => OTPInputState();
}

class OTPInputState extends State<OTPInput> {
  late List<TextEditingController> controllers;
  late List<FocusNode> focusNodes;

  @override
  void initState() {
    super.initState();
    controllers = List.generate(widget.otpLength, (index) => TextEditingController());
    focusNodes = List.generate(widget.otpLength, (index) => FocusNode());

    WidgetsBinding.instance.addPostFrameCallback(
      (_) {
        FocusScope.of(context).requestFocus(focusNodes[0]);
      },
    );
  }

  @override
  void dispose() {
    for (var controller in controllers) {
      controller.dispose();
    }
    for (var focusNode in focusNodes) {
      focusNode.dispose();
    }
    super.dispose();
  }

  void _onTextChanged(int index, String value) {
    // Handle paste: If user pastes full OTP
    if (value.length > 1) {
      List<String> characters = value.split('');
      for (int i = 0; i < widget.otpLength; i++) {
        controllers[i].text = i < characters.length ? characters[i] : '';
      }
      // Move focus to the last field
      if (characters.length >= widget.otpLength) {
        focusNodes[widget.otpLength - 1].requestFocus();
      } else {
        focusNodes[characters.length].requestFocus();
      }
      // Trigger callback if full OTP pasted
      String otp = controllers.map((e) => e.text).join();
      if (otp.length == widget.otpLength) {
        widget.onCompleted(otp);
      }
      return;
    }

    // Handle single character input
    if (value.isNotEmpty && index < widget.otpLength - 1) {
      FocusScope.of(context).requestFocus(focusNodes[index + 1]);
    } else if (value.isEmpty && index > 0) {
      FocusScope.of(context).requestFocus(focusNodes[index - 1]);
    }

    // Trigger callback when full OTP is typed
    String otp = controllers.map((e) => e.text).join();
    if (otp.length == widget.otpLength) {
      widget.onCompleted(otp);
    }
  }

  @override
  Widget build(BuildContext context) {
    double screenWidth = MediaQuery.of(context).size.width;
    double boxSize = screenWidth / (widget.otpLength + 2);

    return KeyboardActions(
      doneText: widget.keyboardActionsLastText,
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: List.generate(
          widget.otpLength,
          (index) {
            return Container(
              margin: const EdgeInsets.symmetric(
                horizontal: 5,
              ),
              width: boxSize,
              child: MainTextFormField(
                textDirection: TextDirection.ltr,
                controller: controllers[index],
                focusNode: focusNodes[index],
                keyboardType: TextInputType.number,
                textAlign: TextAlign.center,
                style: t6w500,
                radius: 12,
                textInputAction: index == widget.otpLength - 1 ? TextInputAction.done : TextInputAction.next,
                inputFormatters: [
                  FilteringTextInputFormatter.digitsOnly,
                ],
                decoration: InputDecoration(
                  focusColor: sl<Config>().theme!.lightBlueSky,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
                onChanged: (value) => _onTextChanged(index, value),
              ),
            );
          },
        ),
      ),
    );
  }
}

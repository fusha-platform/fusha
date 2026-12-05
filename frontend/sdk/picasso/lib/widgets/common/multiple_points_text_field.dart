import 'package:material_ui/material_ui.dart';
import 'package:keyboard_actions/keyboard_actions.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/widgets/common/main_text_field.dart';

class MultiplePointsTextField extends StatefulWidget {
  final ValueChanged<List<String>> onPointsChanged;
  final List<TextEditingController> controllers;
  final String textFieldHint;
  final String buttonTitle;
  final String? keyboardNext;
  final String? keyboardDone;

  const MultiplePointsTextField({
    super.key,
    required this.onPointsChanged,
    required this.controllers,
    required this.textFieldHint,
    required this.buttonTitle,
    this.keyboardNext,
    this.keyboardDone,
  });

  @override
  MultiplePointsTextFieldState createState() => MultiplePointsTextFieldState();
}

class MultiplePointsTextFieldState extends State<MultiplePointsTextField> {
  late List<TextEditingController> internalControllers;
  List<FocusNode> focusNodes = [];
  List<String> points = [];

  @override
  void initState() {
    super.initState();
    _initializeControllers();
  }

  @override
  void didUpdateWidget(MultiplePointsTextField oldWidget) {
    super.didUpdateWidget(oldWidget);

    // Check if the controllers list changed from parent
    if (oldWidget.controllers.length != widget.controllers.length ||
        !_areControllersSame(oldWidget.controllers, widget.controllers)) {
      // Dispose old focus nodes
      for (var node in focusNodes) {
        node.dispose();
      }

      // Reinitialize with new controllers
      _initializeControllers();
    }
  }

  void _initializeControllers() {
    internalControllers = List.from(widget.controllers);

    if (internalControllers.isEmpty) {
      internalControllers.add(TextEditingController());
      widget.controllers.add(internalControllers.last);
    }

    focusNodes = List.generate(internalControllers.length, (_) => FocusNode());
    points = internalControllers.map((c) => c.text).toList();
  }

  bool _areControllersSame(List<TextEditingController> old, List<TextEditingController> current) {
    if (old.length != current.length) return false;
    for (int i = 0; i < old.length; i++) {
      if (old[i] != current[i]) return false;
    }
    return true;
  }

  void addPoint() {
    setState(
      () {
        final newController = TextEditingController();
        internalControllers.add(newController);
        widget.controllers.add(newController);
        focusNodes.add(FocusNode());
        points.add('');
      },
    );
  }

  void removePoint(int index) {
    if (internalControllers.length > 1) {
      setState(
        () {
          internalControllers[index].dispose();
          focusNodes[index].dispose();
          internalControllers.removeAt(index);
          widget.controllers.removeAt(index);
          focusNodes.removeAt(index);
          points.removeAt(index);
          widget.onPointsChanged(points);
        },
      );
    }
  }

  void updatePoint(int index, String value) {
    setState(
      () {
        points[index] = value;
        widget.onPointsChanged(points);
      },
    );
  }

  @override
  void dispose() {
    for (var node in focusNodes) {
      node.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return KeyboardActions(
      doneText: widget.keyboardDone,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: List.generate(
          internalControllers.length,
          (index) {
            final isLast = index == internalControllers.length - 1;
            return Padding(
              padding: const EdgeInsets.only(bottom: 15),
              child: Column(
                children: [
                  MainTextField(
                    hint: '${widget.textFieldHint} ${index + 1}...',
                    controller: internalControllers[index],
                    focusNode: focusNodes[index],
                    onChanged: (value) => updatePoint(index, value),
                    maxLines: null,
                    keyboardType: TextInputType.multiline,
                    textInputAction: isLast ? TextInputAction.done : TextInputAction.next,
                    onSubmitted: (_) {
                      if (!isLast) {
                        focusNodes[index + 1].requestFocus();
                      } else {
                        focusNodes[index].unfocus();
                      }
                    },
                    suffixIcon: internalControllers.length > 1
                        ? IconButton(
                            icon: Icon(Icons.remove_circle, color: sl<Config>().theme!.red6),
                            onPressed: () => removePoint(index),
                          )
                        : null,
                  ),
                  const SizedBox(height: 10),
                  if (isLast)
                    Align(
                      alignment: Alignment.centerRight,
                      child: ElevatedButton.icon(
                        icon: const Icon(Icons.add),
                        label: Text(widget.buttonTitle),
                        onPressed: addPoint,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: sl<Config>().theme!.lightBlueSky,
                          foregroundColor: sl<Config>().theme!.superWhite,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 20,
                            vertical: 14,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

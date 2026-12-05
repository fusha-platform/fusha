import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:picasso/widgets/common/flux_image.dart';
import 'package:picasso/utils/images_linker.dart';

import '../../di/injection_container.dart';
import '../../models/config.dart';
import '../../models/text_styles.dart';

class AutocompleteField extends StatefulWidget {
  final TextEditingController? controller;
  final ValueChanged<String>? onChanged;
  final Function(String)? onSelected;
  final String hintText;
  final TextStyle? hintStyle;
  final Widget? prefixIcon;
  final FocusNode? focusNode;
  final Future<List<String>> Function(String) fetchSuggestions; // Function to fetch suggestions
  final int debounceDelay; // Delay for debouncing

  const AutocompleteField({
    super.key,
    this.controller,
    this.onChanged,
    this.onSelected,
    required this.hintText,
    this.hintStyle,
    this.prefixIcon,
    this.focusNode,
    required this.fetchSuggestions, // Fetch suggestions function
    this.debounceDelay = 300, // Default debounce delay
  });

  @override
  State<AutocompleteField> createState() => _AutocompleteFieldState();
}

class _AutocompleteFieldState extends State<AutocompleteField> {
  List<String> _suggestions = [];
  bool _isLoading = false;
  final _debounce = Debouncer();

  void _onSearchChanged(String query) {
    if (query.isNotEmpty) {
      _debounce.run(
        () async {
          setState(
            () {
              _isLoading = true;
            },
          );
          final suggestions = await widget.fetchSuggestions(query);
          setState(
            () {
              _suggestions = suggestions;
              _isLoading = false;
            },
          );
        },
        widget.debounceDelay,
      );
    } else {
      setState(
        () {
          _suggestions = [];
        },
      );
    }
    if (widget.onChanged != null) {
      widget.onChanged!(query);
    }
  }

  void _onSuggestionSelected(String suggestion) {
    if (widget.onSelected != null) {
      widget.onSelected!(suggestion);
    }
    if (widget.controller != null) {
      widget.controller?.text = suggestion;
    }
    setState(
      () {
        _suggestions = [];
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        TextField(
          controller: widget.controller,
          onChanged: _onSearchChanged,
          focusNode: widget.focusNode,
          decoration: InputDecoration(
            hintText: widget.hintText,
            hintStyle: widget.hintStyle ??
                t8w400.copyWith(
                  color: sl<Config>().theme!.lightSteelBlue,
                ),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: BorderSide(
                color: sl<Config>().theme!.grey10,
              ),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: BorderSide(
                color: sl<Config>().theme!.lightBlueSky,
              ),
            ),
            focusColor: sl<Config>().theme!.lightBlueSky,
            filled: true,
            fillColor: sl<Config>().theme!.grey7,
            contentPadding: const EdgeInsets.symmetric(horizontal: 12),
            prefixIcon: widget.prefixIcon ??
                FluxImage(
                  image: ImagesLinker.instance.search,
                  fit: BoxFit.scaleDown,
                  color: sl<Config>().theme!.lightSteelBlue,
                ),
            suffixIcon: (widget.controller?.text.isEmpty ?? true)
                ? null
                : IconButton(
                    icon: const Icon(Icons.close),
                    onPressed: () {
                      widget.controller?.text = '';
                      if (widget.onChanged != null) {
                        widget.onChanged!('');
                      }
                    },
                  ),
          ),
        ),
        if (_suggestions.isNotEmpty)
          Container(
            margin: const EdgeInsets.only(top: 5),
            padding: const EdgeInsets.symmetric(horizontal: 10),
            decoration: BoxDecoration(
              color: sl<Config>().theme!.superWhite,
              borderRadius: BorderRadius.circular(12),
            ),
            child: ListView.builder(
              shrinkWrap: true,
              itemCount: _suggestions.length,
              padding: const EdgeInsets.all(0),
              itemBuilder: (context, index) {
                final suggestion = _suggestions[index];
                return ListTile(
                  title: Row(
                    mainAxisAlignment: MainAxisAlignment.start,
                    spacing: 5,
                    children: [
                      Icon(
                        Icons.location_pin,
                        color: sl<Config>().theme!.midNightBlue,
                      ),
                      Expanded(
                        child: Text(
                          suggestion,
                          style: t8w500,
                        ),
                      ),
                    ],
                  ),
                  onTap: () => _onSuggestionSelected(suggestion),
                );
              },
            ),
          ),
        if (_isLoading)
          const Padding(
            padding: EdgeInsets.all(8.0),
            child: Center(child: CircularProgressIndicator()),
          ),
      ],
    );
  }
}

class Debouncer {
  Timer? _timer;

  void run(VoidCallback callback, int delay) {
    _timer?.cancel();
    _timer = Timer(Duration(milliseconds: delay), callback);
  }
}

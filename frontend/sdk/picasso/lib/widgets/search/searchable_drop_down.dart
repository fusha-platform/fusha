import 'package:material_ui/material_ui.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/text_styles.dart';

import '../../di/injection_container.dart';

class SearchableDropdown extends StatefulWidget {
  final String textTitle;
  final String? hint;
  final String? searchHint;
  final String? searchMessageHint;
  final TextStyle? textTitleStyle;
  final List<DropdownMenuItem<dynamic>> items;
  final Function(dynamic)? onChanged;
  final Function(String)? onInputChanged;
  final dynamic value;
  final bool hasError;
  final String? errorMessage;
  final TextStyle? hintStyle;
  final Color? fillColor;
  final Color? bgColor;
  final Color? dropdownColor;
  final bool isRTL;

  const SearchableDropdown({
    super.key,
    required this.textTitle,
    required this.items,
    this.hint,
    this.searchHint,
    this.searchMessageHint,
    this.onChanged,
    this.onInputChanged,
    this.textTitleStyle,
    this.value,
    this.hasError = false,
    this.errorMessage,
    this.hintStyle,
    this.fillColor,
    this.bgColor,
    this.dropdownColor,
    this.isRTL = false,
  });

  @override
  State<SearchableDropdown> createState() => _SearchableDropdownState();
}

class _SearchableDropdownState extends State<SearchableDropdown> {
  final TextEditingController _searchController = TextEditingController();
  final FocusNode _searchFocusNode = FocusNode();
  List<DropdownMenuItem<dynamic>> _filteredItems = [];
  bool _isDropdownOpen = false;
  OverlayEntry? _overlayEntry;
  final LayerLink _layerLink = LayerLink();
  String? _displayText;

  @override
  void initState() {
    super.initState();
    _filteredItems = widget.items;

    // Set initial value if provided
    if (widget.value != null) {
      _displayText = widget.value.toString();
      _searchController.text = _displayText ?? '';
    }

    // Listen for focus changes to show/hide dropdown
    _searchFocusNode.addListener(_onFocusChange);
  }

  void _onFocusChange() {
    if (_searchFocusNode.hasFocus && !_isDropdownOpen) {
      _showOverlay();
    } else if (!_searchFocusNode.hasFocus && _isDropdownOpen) {
      _removeOverlay();
    }
  }

  @override
  void didUpdateWidget(SearchableDropdown oldWidget) {
    super.didUpdateWidget(oldWidget);

    // Update the controller text if the value changes externally
    if (widget.value != oldWidget.value && widget.value != null) {
      _displayText = widget.value.toString();
      _searchController.text = _displayText ?? '';
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    _searchFocusNode.removeListener(_onFocusChange);
    _searchFocusNode.dispose();
    _removeOverlay();
    super.dispose();
  }

  void _updateSearchResults(String searchQuery) {
    setState(() {
      if (searchQuery.isEmpty) {
        _filteredItems = widget.items;
      } else {
        _filteredItems = widget.items.where(
          (item) {
            final itemText = item.value.toString().toLowerCase();
            return itemText.contains(searchQuery.toLowerCase());
          },
        ).toList();
      }
    });

    // Update overlay if it's open
    if (_isDropdownOpen) {
      _updateOverlay();
    }

    // Call external onInputChanged callback if provided
    if (widget.onInputChanged != null) {
      widget.onInputChanged!(searchQuery);
    }
  }

  void _removeOverlay() {
    if (_overlayEntry != null) {
      _overlayEntry!.remove();
      _overlayEntry = null;
      setState(() {
        _isDropdownOpen = false;
      });
    }
  }

  void _updateOverlay() {
    if (_overlayEntry != null) {
      _removeOverlay();
    }
    _showOverlay();
  }

  void _toggleDropdown() {
    if (_isDropdownOpen) {
      _removeOverlay();
      _searchFocusNode.unfocus();
    } else {
      _searchFocusNode.requestFocus();
      _showOverlay();
    }
  }

  void _showOverlay() {
    final RenderBox renderBox = context.findRenderObject() as RenderBox;
    final size = renderBox.size;

    setState(() {
      _isDropdownOpen = true;
    });

    _overlayEntry = OverlayEntry(
      builder: (context) => Positioned(
        width: size.width,
        child: CompositedTransformFollower(
          link: _layerLink,
          showWhenUnlinked: false,
          offset: const Offset(0, 55),
          child: Material(
            elevation: 4,
            borderRadius: BorderRadius.circular(12),
            color: widget.dropdownColor ?? sl<Config>().theme!.white0,
            child: Container(
              constraints: const BoxConstraints(
                maxHeight: 350,
                minHeight: 50,
              ),
              decoration: BoxDecoration(
                border: Border.all(
                  color: sl<Config>().theme!.grey10,
                ),
                borderRadius: BorderRadius.circular(12),
              ),
              child: _filteredItems.isEmpty
                  ? Center(
                      child: Padding(
                        padding: const EdgeInsets.all(16.0),
                        child: Text(
                          widget.searchMessageHint ?? 'No results found',
                          style: t8w400.copyWith(
                            color: sl<Config>().theme!.lightSteelBlue,
                          ),
                        ),
                      ),
                    )
                  : ScrollConfiguration(
                      behavior: ScrollConfiguration.of(context).copyWith(scrollbars: false),
                      child: SingleChildScrollView(
                        child: Column(
                          children: _filteredItems
                              .map(
                                (item) => InkWell(
                                  onTap: () {
                                    // Update the text field with the selected value
                                    _displayText = item.value.toString();
                                    _searchController.text = _displayText ?? '';

                                    // Call the onChanged callback
                                    if (widget.onChanged != null) {
                                      widget.onChanged!(item.value);
                                    }

                                    // Close the dropdown
                                    _searchFocusNode.unfocus();
                                  },
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 16,
                                      vertical: 12,
                                    ),
                                    width: double.infinity,
                                    child: item.child,
                                  ),
                                ),
                              )
                              .toList(),
                        ),
                      ),
                    ),
            ),
          ),
        ),
      ),
    );

    Overlay.of(context).insert(_overlayEntry!);
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (widget.textTitle.isNotEmpty) ...[
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 5),
            child: Text(
              widget.textTitle,
              textAlign: TextAlign.start,
              style: widget.textTitleStyle ??
                  t8w600.copyWith(
                    fontWeight: FontWeight.w700,
                    color: sl<Config>().theme!.customerColor,
                  ),
            ),
          ),
          const SizedBox(height: 10),
        ],
        CompositedTransformTarget(
          link: _layerLink,
          child: Container(
            height: 48,
            decoration: BoxDecoration(
              color: widget.bgColor,
              border: Border.all(
                color: widget.hasError ? sl<Config>().theme!.red6 : sl<Config>().theme!.grey17,
              ),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _searchController,
                    focusNode: _searchFocusNode,
                    onTap: _showOverlay,
                    onChanged: _updateSearchResults,
                    decoration: InputDecoration(
                      hintText: widget.hint ?? 'Search...',
                      hintStyle: widget.hintStyle ??
                          t8w700.copyWith(
                            color: sl<Config>().theme!.lightSteelBlue,
                          ),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 16),
                      border: InputBorder.none,
                    ),
                    style: t8w700.copyWith(
                      color: sl<Config>().theme!.black,
                    ),
                  ),
                ),
                GestureDetector(
                  onTap: _toggleDropdown,
                  child: Padding(
                    padding: const EdgeInsets.only(right: 16),
                    child: Icon(
                      _isDropdownOpen
                          ? Icons.keyboard_arrow_up
                          : widget.isRTL
                              ? Icons.keyboard_arrow_left
                              : Icons.keyboard_arrow_right,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        if (widget.hasError && widget.errorMessage != null)
          Padding(
            padding: const EdgeInsets.all(10),
            child: Text(
              widget.errorMessage ?? '',
              style: t9w500.copyWith(color: sl<Config>().theme!.red6),
            ),
          ),
      ],
    );
  }
}

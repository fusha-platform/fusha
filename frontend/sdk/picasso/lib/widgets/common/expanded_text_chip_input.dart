import 'package:material_ui/material_ui.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/text_styles.dart';
import 'package:picasso/widgets/common/title_text_field_widget.dart';

class ExpandableTextChipInput extends StatefulWidget {
  /// Items list - will be updated directly when changes occur
  final List<String> items;

  /// Function called when the items list changes
  final Function(List<String>)? onChanged;

  /// External controller for the text field
  final TextEditingController? controller;

  /// Maximum number of visible items when collapsed
  final int maxVisible;

  /// Whether to start in expanded state
  final bool initiallyExpanded;

  /// Custom decoration for the container holding chips
  final BoxDecoration? containerDecoration;

  /// Title text displayed above the input field
  final String? textTitle;

  /// Hint text displayed in the empty input field
  final String? textHint;

  /// Message displayed when no items are added
  final String noItemsAdded;

  /// Label for the add button
  final String buttonAdd;

  /// Label for the update button when editing an item
  final String buttonUpdate;

  /// Text displayed for item count (e.g., "Items (5)")
  final String? messageCount;

  /// Text for the expand button when list is expanded
  final String? exapndedActiveText;

  /// Text for the expand button when list is collapsed
  final String? exapndedUnactiveText;

  const ExpandableTextChipInput({
    super.key,
    required this.items,
    this.onChanged,
    this.controller,
    this.maxVisible = 5,
    this.initiallyExpanded = false,
    this.containerDecoration,
    this.textTitle,
    this.textHint,
    this.noItemsAdded = 'No items added yet',
    this.buttonAdd = 'Add',
    this.buttonUpdate = 'Update',
    this.messageCount,
    this.exapndedActiveText,
    this.exapndedUnactiveText,
  });

  @override
  State<ExpandableTextChipInput> createState() => _ExpandableTextChipInputState();
}

class _ExpandableTextChipInputState extends State<ExpandableTextChipInput> {
  late TextEditingController _controller;
  int? _editingIndex;
  late bool _expanded;
  bool _isInternalController = false;

  @override
  void initState() {
    super.initState();

    // Initialize controller
    if (widget.controller != null) {
      _controller = widget.controller!;
    } else {
      _controller = TextEditingController();
      _isInternalController = true;
    }

    // Initialize expanded state
    _expanded = widget.initiallyExpanded;
  }

  @override
  void dispose() {
    // Only dispose internally created controllers
    if (_isInternalController) {
      _controller.dispose();
    }
    super.dispose();
  }

  void _addOrUpdateItem() {
    final text = _controller.text.trim();
    if (text.isEmpty) return;

    setState(
      () {
        if (_editingIndex != null) {
          widget.items[_editingIndex!] = text;
          _editingIndex = null;
        } else if (!widget.items.contains(text)) {
          widget.items.add(text);
        }
        _controller.clear();
      },
    );

    widget.onChanged?.call(widget.items);
  }

  void _startEditing(int index) {
    setState(
      () {
        _controller.text = widget.items[index];
        _editingIndex = index;
      },
    );
    // Ensure focus on the text field
    // FocusScope.of(context).requestFocus(FocusNode());
  }

  void _removeItem(int index) {
    setState(
      () {
        widget.items.removeAt(index);
        if (_editingIndex == index) {
          _controller.clear();
          _editingIndex = null;
        } else if (_editingIndex != null && _editingIndex! > index) {
          _editingIndex = _editingIndex! - 1;
        }
      },
    );

    widget.onChanged?.call(widget.items);
  }

  @override
  Widget build(BuildContext context) {
    final isEditing = _editingIndex != null;
    final showToggle = widget.items.length > widget.maxVisible;
    final visibleItems = _expanded ? widget.items : widget.items.take(widget.maxVisible).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: TitleWithTextField(
                textTitle: widget.textTitle ?? '',
                textFiledHint: widget.textHint ?? 'Enter a value',
                controller: _controller,
                onFieldSubmitted: (_) => _addOrUpdateItem(),
                maxLines: 4,
                suffixIcon: _controller.text.isNotEmpty
                    ? IconButton(
                        icon: Icon(
                          Icons.cancel,
                          size: 20,
                          color: sl<Config>().theme!.red1,
                        ),
                        onPressed: () {
                          _controller.clear();
                          if (isEditing) {
                            setState(
                              () {
                                _editingIndex = null;
                              },
                            );
                          }
                        },
                      )
                    : null,
              ),
            ),
            const SizedBox(
              width: 8,
            ),
            ElevatedButton.icon(
              onPressed: _addOrUpdateItem,
              style: ElevatedButton.styleFrom(
                backgroundColor: isEditing ? sl<Config>().theme!.green3 : sl<Config>().theme!.lightBlueSky,
                foregroundColor: sl<Config>().theme!.superWhite,
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 12,
                ),
              ),
              icon: Icon(
                isEditing ? Icons.check : Icons.add,
                color: sl<Config>().theme!.superWhite,
              ),
              label: Text(
                isEditing ? widget.buttonUpdate : widget.buttonAdd,
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        if (widget.items.isNotEmpty) ...[
          Row(
            children: [
              Text(
                widget.messageCount ?? 'Items (${widget.items.length})',
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 16,
                ),
              ),
              const Spacer(),
              if (showToggle)
                TextButton.icon(
                  onPressed: () {
                    setState(
                      () {
                        _expanded = !_expanded;
                      },
                    );
                  },
                  icon: Icon(
                    _expanded ? Icons.expand_less : Icons.expand_more,
                    size: 20,
                  ),
                  label: Text(
                    _expanded
                        ? widget.exapndedActiveText ?? 'Show less'
                        : widget.exapndedUnactiveText ?? 'Show all (${widget.items.length})',
                    style: t8w500.copyWith(
                      color: sl<Config>().theme!.lightBlueSky,
                    ),
                  ),
                  style: TextButton.styleFrom(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 8),
        ],
        if (widget.items.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 12),
            child: Center(
              child: Text(
                widget.noItemsAdded,
                style: t7w500.copyWith(
                  color: sl<Config>().theme!.customerColor,
                ),
              ),
            ),
          )
        else
          Container(
            padding: const EdgeInsets.all(8),
            decoration: widget.containerDecoration,
            child: Wrap(
              spacing: 8,
              runSpacing: 8,
              children: visibleItems.asMap().entries.map(
                (entry) {
                  final value = entry.value;
                  // Find the actual index in the original list
                  final actualIndex = widget.items.indexOf(value);

                  // Truncate text if too long
                  String displayText = value;
                  if (displayText.split(' ').length > 5) {
                    final words = displayText.split(' ').take(5).join(' ');
                    displayText = '$words...';
                  }
                  Color? isEditingColor = _editingIndex == actualIndex ? sl<Config>().theme!.superWhite : null;

                  return InputChip(
                    label: Tooltip(
                      message: value,
                      child: Text(
                        displayText,
                        overflow: TextOverflow.ellipsis,
                        style: t8w500.copyWith(
                          color: isEditingColor,
                        ),
                      ),
                    ),
                    deleteIcon: Icon(
                      Icons.close,
                      size: 18,
                      color: isEditingColor,
                    ),
                    onDeleted: () => _removeItem(actualIndex),
                    onPressed: () => _startEditing(actualIndex),
                    backgroundColor:
                        _editingIndex == actualIndex ? sl<Config>().theme!.lightSteelBlue : sl<Config>().theme!.superWhite,
                    elevation: 1,
                    padding: const EdgeInsets.symmetric(horizontal: 4),
                    side: BorderSide(color: sl<Config>().theme!.grey0),
                    avatar: _editingIndex == actualIndex
                        ? Icon(
                            Icons.edit,
                            size: 16,
                            color: isEditingColor,
                          )
                        : null,
                  );
                },
              ).toList(),
            ),
          ),
      ],
    );
  }
}

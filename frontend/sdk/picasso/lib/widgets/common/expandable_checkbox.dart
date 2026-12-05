import 'package:material_ui/material_ui.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/text_styles.dart';

import 'custom_checkbox_list_tile.dart';

/// A customizable and reusable expandable checklist widget that uses
/// [CustomCheckboxListTile] and a generic map-based structure.
///
/// - T is the data type used for keys.
/// - Each item is represented by a key and a boolean indicating selection.
///
/// You can customize:
/// - The rendering of each item using [itemBuilder]
/// - Initial expanded state
/// - Label styling via [textTileStyle]
/// - "Select All" / "Unselect All" behavior and text
/// - Search functionality with [enableSearch] and [searchFilter]
class ExpandableCheckList<T> extends StatefulWidget {
  /// Map of item data to their checked status.
  final Map<T, bool> items;

  /// Builder to define how each item is rendered.
  final Widget Function(T data) itemBuilder;

  /// Whether the checklist starts expanded.
  final bool initiallyExpanded;

  /// Optional style for the "Select All" title text.
  final TextStyle? textTileStyle;

  /// Text to show when all items are selected (e.g., "Unselect All").
  final String unselectAllText;

  /// Text to show when some or no items are selected (e.g., "Select All").
  final String selectAllText;

  /// elevation of the card
  final double? elevation;

  // Card margin from the layout it slef
  final EdgeInsetsGeometry? margin;

  /// Card content padding when expaned select,deselect with checkbox
  final EdgeInsetsGeometry? haederContentPadding;

  /// Card content padding when expaned select,deselect with checkbox
  final EdgeInsetsGeometry? contentPadding;

  // Shape of Card you can edit as you want , by defual we have a raduis
  final ShapeBorder? shape;

  /// Color of Card
  final Color? color;

  // onChange function to handle any edits with checked, unchecked
  final ValueChanged<Map<T, bool>>? onChanged;

  /// Enable/disable search functionality
  final bool enableSearch;

  /// Function to filter items based on search query
  /// Should return true if the item matches the search query
  /// This is required when enableSearch is true
  final bool Function(T data, String query)? searchFilter;

  /// Placeholder text for search field
  final String searchHintText;

  final String? dataNotFound;

  /// Style for search field
  final TextStyle? searchTextStyle;

  /// Search field decoration
  final InputDecoration? searchDecoration;

  /// Padding around search field
  final EdgeInsetsGeometry? searchPadding;

  /// Callback when filtered data changes due to search
  final ValueChanged<Map<T, bool>>? onFilteredDataChanged;

  final bool showSelectAllCheckBox;

  const ExpandableCheckList({
    super.key,
    required this.items,
    required this.itemBuilder,
    this.initiallyExpanded = false,
    this.textTileStyle,
    this.unselectAllText = 'Unselect All',
    this.selectAllText = 'Select All',
    this.elevation,
    this.margin,
    this.haederContentPadding,
    this.contentPadding,
    this.shape,
    this.color,
    this.onChanged,
    this.enableSearch = false,
    this.searchFilter,
    this.searchHintText = 'Search...',
    this.dataNotFound,
    this.searchTextStyle,
    this.searchDecoration,
    this.searchPadding,
    this.onFilteredDataChanged,
    this.showSelectAllCheckBox = true,
  }) : assert(!enableSearch || searchFilter != null, 'searchFilter is required when enableSearch is true');

  @override
  State<ExpandableCheckList<T>> createState() => _ExpandableCheckListState<T>();
}

class _ExpandableCheckListState<T> extends State<ExpandableCheckList<T>> {
  late bool isExpanded;
  late Map<T, bool> items;
  late Map<T, bool> filteredItems;
  late TextEditingController searchController;
  String searchQuery = '';

  @override
  void initState() {
    super.initState();
    isExpanded = widget.initiallyExpanded;
    items = Map<T, bool>.from(widget.items);
    filteredItems = Map<T, bool>.from(items);
    searchController = TextEditingController();
    searchController.addListener(_onSearchChanged);
  }

  @override
  void dispose() {
    searchController.removeListener(_onSearchChanged);
    searchController.dispose();
    super.dispose();
  }

  void _onSearchChanged() {
    setState(() {
      searchQuery = searchController.text.toLowerCase().trim();
      _updateFilteredItems();
    });
  }

  void _updateFilteredItems() {
    if (!widget.enableSearch || searchQuery.isEmpty || widget.searchFilter == null) {
      filteredItems = Map<T, bool>.from(items);
    } else {
      filteredItems = Map<T, bool>.fromEntries(
        items.entries.where((entry) => widget.searchFilter!(entry.key, searchQuery)),
      );
    }
    // Notify parent about filtered data changes
    widget.onFilteredDataChanged?.call(Map<T, bool>.from(filteredItems));
  }

  bool get isAllSelected => items.values.every((v) => v);
  bool get isNoneSelected => items.values.every((v) => !v);

  // For filtered items
  bool get isAllFilteredSelected => filteredItems.values.every((v) => v);

  void toggleExpand() => setState(() => isExpanded = !isExpanded);

  void toggleSelectAll() {
    final newState = !isAllSelected;
    setState(
      () {
        items.updateAll((key, value) => newState);
        _updateFilteredItems();
        if (!newState) isExpanded = true; // Expand when deselecting all
      },
    );
    widget.onChanged?.call(Map<T, bool>.from(items));
  }

  void toggleSelectAllFiltered() {
    final newState = !isAllFilteredSelected;
    setState(
      () {
        // Update only filtered items
        for (final key in filteredItems.keys) {
          items[key] = newState;
        }
        _updateFilteredItems();
        if (!newState) isExpanded = true;
      },
    );
    widget.onChanged?.call(Map<T, bool>.from(items));
  }

  void toggleItem(T key) {
    setState(
      () {
        items[key] = !(items[key] ?? false);
        _updateFilteredItems();
      },
    );
    widget.onChanged?.call(Map<T, bool>.from(items));
  }

  void clearSearch() {
    searchController.clear();
  }

  @override
  void didUpdateWidget(covariant ExpandableCheckList<T> oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.items != widget.items) {
      setState(
        () {
          items = Map<T, bool>.from(widget.items);
          _updateFilteredItems();
        },
      );
    }
  }

  Widget _buildSearchField() {
    if (!widget.enableSearch) return const SizedBox.shrink();

    return Padding(
      padding: widget.searchPadding ?? const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: TextField(
        controller: searchController,
        style: widget.searchTextStyle ?? const TextStyle(fontSize: 14),
        decoration: widget.searchDecoration ??
            InputDecoration(
              hintText: widget.searchHintText,
              prefixIcon: Icon(
                Icons.search,
                color: sl<Config>().theme!.grey2,
                size: 20,
              ),
              suffixIcon: searchQuery.isNotEmpty
                  ? IconButton(
                      icon: Icon(
                        Icons.clear,
                        color: sl<Config>().theme!.grey2,
                        size: 20,
                      ),
                      onPressed: clearSearch,
                    )
                  : null,
              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
                borderSide: BorderSide(color: sl<Config>().theme!.grey2),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
                borderSide: BorderSide(color: sl<Config>().theme!.grey2),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
                borderSide: BorderSide(color: sl<Config>().theme!.customerColor),
              ),
              filled: true,
              fillColor: sl<Config>().theme!.white0,
            ),
      ),
    );
  }

  Widget _buildSelectAllHeader() {
    final titleTextStyle = widget.textTileStyle ??
        t8w600.copyWith(
          fontWeight: FontWeight.w700,
          color: sl<Config>().theme!.customerColor,
        );

    // Show filtered state if search is active
    final useFilteredLogic = widget.enableSearch && searchQuery.isNotEmpty;
    final allSelected = useFilteredLogic ? isAllFilteredSelected : isAllSelected;
    final selectAllLabel = allSelected ? widget.unselectAllText : widget.selectAllText;

    return InkWell(
      onTap: toggleExpand,
      borderRadius: BorderRadius.circular(8),
      child: Row(
        children: [
          if (widget.showSelectAllCheckBox) ...[
            Checkbox(
              value: allSelected,
              onChanged: (_) => useFilteredLogic ? toggleSelectAllFiltered() : toggleSelectAll(),
              activeColor: sl<Config>().theme!.customerColor,
            ),
          ],
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              selectAllLabel,
              style: titleTextStyle,
            ),
          ),
          if (widget.enableSearch && searchQuery.isNotEmpty)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: sl<Config>().theme!.customerColor.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(
                '${filteredItems.length}',
                style: TextStyle(
                  fontSize: 12,
                  color: sl<Config>().theme!.customerColor,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          const SizedBox(width: 8),
          Icon(
            isExpanded ? Icons.keyboard_arrow_down : Icons.keyboard_arrow_right,
            color: sl<Config>().theme!.grey2,
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Card(
      color: widget.color ?? sl<Config>().theme!.white0,
      elevation: widget.elevation,
      margin: widget.margin,
      shape: widget.shape ??
          RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
      child: Padding(
        padding: widget.haederContentPadding ??
            const EdgeInsets.symmetric(
              horizontal: 8,
              vertical: 10,
            ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _buildSelectAllHeader(),
            if (isExpanded) ...[
              _buildSearchField(),
              AnimatedContainer(
                duration: const Duration(milliseconds: 300),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: filteredItems.entries.map(
                    (entry) {
                      final data = entry.key;
                      final isChecked = entry.value;
                      return CustomCheckboxListTile(
                        value: isChecked,
                        onChanged: (_) => toggleItem(data),
                        title: widget.itemBuilder(data),
                        activeColor: sl<Config>().theme!.customerColor,
                      );
                    },
                  ).toList(),
                ),
              ),
              if (widget.enableSearch && filteredItems.isEmpty && searchQuery.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.all(16),
                  child: Text(
                    widget.dataNotFound != null ? '${widget.dataNotFound} "$searchQuery"' : 'No items found for "$searchQuery"',
                    style: TextStyle(
                      color: sl<Config>().theme!.grey2,
                      fontStyle: FontStyle.italic,
                    ),
                  ),
                ),
            ],
          ],
        ),
      ),
    );
  }
}

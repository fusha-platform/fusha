import 'package:material_ui/material_ui.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/text_styles.dart';

import '../../di/injection_container.dart';

class SearchableDropdownV2 extends StatefulWidget {
  final TextEditingController? controller;
  final FocusNode? focusNode;
  final String label;
  final String? hint;
  final TextStyle? labelStyle;
  final TextStyle? hintStyle;
  final List<DropdownMenuEntry<dynamic>> items;
  final dynamic value;
  final Function(dynamic)? onSelected;
  final bool hasError;
  final String? errorText;
  final Color? bgColor;
  final bool isRTL;
  final bool isOpen;
  final void Function()? onTap;
  final bool enableFilter;
  final Color? menuBgColor;
  final MenuStyle? menuStyle;
  final double? dropDownFiledWidth;
  final bool enabled;
  final Widget? trailingIcon;

  const SearchableDropdownV2({
    super.key,
    this.controller,
    required this.label,
    required this.items,
    this.value,
    this.focusNode,
    this.hint,
    this.labelStyle,
    this.hintStyle,
    this.onSelected,
    this.hasError = false,
    this.errorText,
    this.bgColor,
    this.isRTL = false,
    this.isOpen = false,
    this.onTap,
    this.enableFilter = true,
    this.menuBgColor,
    this.menuStyle,
    this.dropDownFiledWidth,
    this.enabled = true,
    this.trailingIcon,
  });

  @override
  State<SearchableDropdownV2> createState() => _SearchableDropdownV2State();
}

class _SearchableDropdownV2State extends State<SearchableDropdownV2> {
  late List<DropdownMenuEntry<dynamic>> _styledItems;

  @override
  void initState() {
    super.initState();
    _styledItems = _buildStyledItems(widget.items);
  }

  @override
  void didUpdateWidget(SearchableDropdownV2 oldWidget) {
    super.didUpdateWidget(oldWidget);

    if (_hasItemsChanged(oldWidget.items, widget.items)) {
      _styledItems = _buildStyledItems(widget.items);
    }
  }

  bool _hasItemsChanged(
    List<DropdownMenuEntry<dynamic>> a,
    List<DropdownMenuEntry<dynamic>> b,
  ) {
    if (identical(a, b)) return false;
    if (a.length != b.length) return true;
    if (a.isEmpty) return false;
    return a.first.value != b.first.value || a.last.value != b.last.value;
  }

  List<DropdownMenuEntry<dynamic>> _buildStyledItems(
    List<DropdownMenuEntry<dynamic>> items,
  ) {
    return [
      for (final entry in items)
        if (entry.style != null)
          entry
        else
          DropdownMenuEntry<dynamic>(
            value: entry.value,
            label: entry.label,
            labelWidget: entry.labelWidget,
            leadingIcon: entry.leadingIcon,
            trailingIcon: entry.trailingIcon,
            enabled: entry.enabled,
            style: MenuItemButton.styleFrom(textStyle: t7w500),
          ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final dropdownWidth = widget.dropDownFiledWidth ?? constraints.maxWidth;
        final dynamicHeight = (widget.items.length * 48.0).clamp(50.0, 400.0);

        return Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (widget.label.isNotEmpty) ...[
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 5),
                child: Text(
                  widget.label,
                  style: widget.labelStyle ??
                      t8w600.copyWith(
                        fontWeight: FontWeight.w700,
                        color: sl<Config>().theme!.customerColor,
                      ),
                ),
              ),
              const SizedBox(height: 10),
            ],
            // Builder gives DropdownMenu its own BuildContext, isolating its
            // Overlay and FocusScope lookups from sibling dropdowns in the
            // same Column. Without this, closing one dropdown can leave a
            // stale focus/overlay reference that blocks sibling interaction.
            Builder(
              builder: (dropdownContext) => DropdownMenu(
                controller: widget.controller,
                focusNode: widget.focusNode,
                enabled: widget.enabled,
                textStyle: t7w500,
                trailingIcon: widget.trailingIcon,
                enableFilter: widget.enableFilter,
                requestFocusOnTap: true,
                hintText: widget.hint ?? '',
                width: dropdownWidth,
                dropdownMenuEntries: _styledItems,
                initialSelection: widget.value,
                onSelected: widget.onSelected,
                enableSearch: true,
                inputDecorationTheme: InputDecorationTheme(
                  floatingLabelBehavior: FloatingLabelBehavior.never,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: BorderSide(
                      color: widget.hasError ? sl<Config>().theme!.red6 : sl<Config>().theme!.grey17,
                    ),
                  ),
                  hintStyle: widget.hintStyle ??
                      t8w700.copyWith(
                        color: sl<Config>().theme!.lightSteelBlue,
                      ),
                  filled: true,
                  fillColor: widget.bgColor ?? Colors.transparent,
                ),
                alignmentOffset: const Offset(0, 5),
                menuStyle: widget.menuStyle ??
                    MenuStyle(
                      backgroundColor: WidgetStateProperty.all(
                        widget.menuBgColor ?? widget.bgColor ?? Theme.of(dropdownContext).scaffoldBackgroundColor,
                      ),
                      // fixedSize takes precedence; maximumSize/minimumSize are
                      // redundant when fixedSize is set and were removed.
                      fixedSize: WidgetStateProperty.all(
                        Size(dropdownWidth, dynamicHeight),
                      ),
                      shape: WidgetStateProperty.all(
                        RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      visualDensity: VisualDensity.comfortable,
                      alignment: AlignmentDirectional.bottomStart,
                      padding: WidgetStateProperty.all(
                        const EdgeInsets.only(top: 10),
                      ),
                    ),
              ),
            ),
            if (widget.hasError && widget.errorText != null)
              Padding(
                padding: const EdgeInsets.all(10),
                child: Text(
                  widget.errorText!,
                  style: t9w500.copyWith(color: sl<Config>().theme!.red6),
                ),
              ),
          ],
        );
      },
    );
  }
}

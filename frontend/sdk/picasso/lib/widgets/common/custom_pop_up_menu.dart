import 'package:material_ui/material_ui.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';

class CustomPopUpMenu extends StatelessWidget {
  final void Function(dynamic)? onSelected;
  final List<PopupMenuEntry<Object?>> Function(BuildContext) itemBuilder;
  final Widget? icon;
  final Color? menuButtonColor;
  const CustomPopUpMenu({
    super.key,
    this.onSelected,
    required this.itemBuilder,
    this.icon,
    this.menuButtonColor,
  });

  @override
  Widget build(BuildContext context) {
    return PopupMenuButton(
      onSelected: onSelected,
      icon: icon ??
          Icon(
            Icons.more_horiz,
            size: 40,
            color: menuButtonColor ?? sl<Config>().theme!.black,
          ),
      itemBuilder: itemBuilder,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(8),
        side: BorderSide(
          color: sl<Config>().theme!.grey17,
        ),
      ),
    );
  }
}

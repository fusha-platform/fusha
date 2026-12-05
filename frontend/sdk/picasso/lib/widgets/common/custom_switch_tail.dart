import 'package:material_ui/material_ui.dart';

import '../../di/injection_container.dart';
import '../../models/config.dart';
import 'flux_image.dart';
import 'custom_switch.dart';

class CustomSwitchListTile extends StatelessWidget {
  final bool value;
  final void Function(bool)? onChanged;
  final String? image;
  final String? title;
  final TextStyle? style;

  const CustomSwitchListTile({
    super.key,
    required this.value,
    this.onChanged,
    this.image,
    this.title,
    this.style,
  });

  @override
  Widget build(BuildContext context) {
    return ListTile(
      contentPadding: EdgeInsets.zero,
      horizontalTitleGap: 2,
      leading: image == null
          ? null
          : FluxImage(
              image: image!,
              width: 25,
              height: 25,
            ),
      title: Text(
        title ?? '-',
        style: style ??
            TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w400,
              color: sl<Config>().theme!.black.withValues(alpha: 0.87),
            ),
      ),
      trailing: onChanged == null
          ? null
          : CustomSwitch(
              value: value,
              onChanged: onChanged!,
              activeColor: sl<Config>().theme!.customerColor,
              inactiveColor: sl<Config>().theme!.grey0,
              activeToggleColor: sl<Config>().theme!.white1,
              inactiveToggleColor: sl<Config>().theme!.white1,
            ),
    );
  }
}

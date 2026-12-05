import 'package:material_ui/material_ui.dart';
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/extensions.dart';

class CountryCode extends StatelessWidget {
  final String countryCode;
  final VoidCallback? onTap;

  const CountryCode({
    super.key,
    this.countryCode = '966',
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    BorderRadius borderRadius = const BorderRadius.horizontal(
      left: Radius.circular(6),
    );

    return Directionality(
      textDirection: TextDirection.ltr,
      child: IntrinsicHeight(
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Material(
              color: sl<Config>().theme!.white1,
              borderRadius: borderRadius,
              child: InkWell(
                borderRadius: borderRadius,
                onTap: onTap,
                child: Center(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 15),
                    child: Text(
                      '+${countryCode.toLocalizedNum()}',
                      textDirection: TextDirection.ltr,
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 16,
                        color: sl<Config>().theme!.black.withValues(alpha: 0.6),
                      ),
                    ),
                  ),
                ),
              ),
            ),
            VerticalDivider(
              width: 0,
              thickness: 1,
              color: sl<Config>().theme!.grey0,
            ),
          ],
        ),
      ),
    );
  }
}

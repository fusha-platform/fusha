library force_update;

import 'package:material_ui/material_ui.dart';
import 'package:picasso/exports.dart';

import 'data/interface_version_source.dart';
import 'models/update_result.dart';
import 'version_checker.dart';

class ForceUpdate {
  final InterfaceVersionSource dataSource;

  late VersionChecker _versionChecker;

  ForceUpdate(this.dataSource);

  Future<UpdateResult> checkShouldUpdate({
    required BuildContext context,
    bool isShowDialog = true,
    Widget Function(UpdateResult updateResult)? dialog,
    VoidCallback? onUpdateLaterPress,
    VoidCallback? onUpdatePress,
  }) async {
    PackageInfo packageInfo = await PackageInfo.fromPlatform();

    String version = packageInfo.version;
    int buildNumber = int.parse(packageInfo.buildNumber);

    _versionChecker = VersionChecker(
      dataSource,
    );

    final UpdateResult updateResult = await _versionChecker.checkShouldUpdate(
      version,
      buildNumber,
    );

    if (isShowDialog) {
      Widget result;
      if (dialog != null) {
        result = dialog(updateResult);
      } else {
        result = AlertDialog(
          title: const Text(
            'Update Alert',
          ),
          content: const Text('We have another app version'),
          actions: [
            if (updateResult == UpdateResult.update)
              TextButton(
                child: const Text("Later"),
                onPressed: () {
                  Navigator.of(context).pop();

                  if (onUpdateLaterPress != null) {
                    onUpdateLaterPress();
                  }
                },
              ),
            TextButton(
              child: const Text("Update"),
              onPressed: () {
                if (onUpdatePress != null) {
                  onUpdatePress();
                }
              },
            )
          ],
        );
      }

      if (updateResult != UpdateResult.noUpdate) {
        await showDialog(
          // ignore: use_build_context_synchronously
          context: context,
          builder: (_) => result,
          barrierDismissible: false,
        );
      }
    }

    return updateResult;
  }
}

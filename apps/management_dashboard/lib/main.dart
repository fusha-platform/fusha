import 'package:material_ui/material_ui.dart';

import 'app/app.dart';
import 'core/di/injection.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  configureDependencies();
  await restorePreferences();
  runApp(const FushaManagementDashboardApp());
}

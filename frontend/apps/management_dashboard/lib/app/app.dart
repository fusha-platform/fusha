import 'package:design_system/design_system.dart';
import 'package:localization/generated/l10n.dart';
import 'package:nerd/nerd.dart';
import 'package:material_ui/material_ui.dart';
import 'package:route_navigator/go_route_navigator.dart';
import 'package:shared_services/shared_services.dart';

import 'package:management_dashboard/core/di/injection.dart';
import 'package:management_dashboard/generated/l10n.dart';

class FushaManagementDashboardApp extends StatelessWidget {
  const FushaManagementDashboardApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiBlocProvider(
      providers: [
        BlocProvider<ThemePreferenceCubit>.value(
          value: getIt<ThemePreferenceCubit>(),
        ),
        BlocProvider<LocalePreferenceCubit>.value(
          value: getIt<LocalePreferenceCubit>(),
        ),
      ],
      child: Builder(
        builder: (context) {
          final themeMode = context.watch<ThemePreferenceCubit>().state;
          final locale = context.watch<LocalePreferenceCubit>().state;

          return MaterialApp.router(
            title: 'Fusha Management',
            debugShowCheckedModeBanner: false,
            locale: locale,
            supportedLocales: AppLocalizations.delegate.supportedLocales,
            localizationsDelegates: [
              AppLocalizations.delegate,
              Translate.delegate,
              ...GlobalMaterialLocalizations.delegates,
            ],
            theme: AppTheme.light(locale: locale),
            darkTheme: AppTheme.dark(locale: locale),
            themeMode: themeMode.themeMode,
            routerConfig: getIt<GoRouteNavigator>().routerConfig,
          );
        },
      ),
    );
  }
}

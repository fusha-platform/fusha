import 'package:design_system/design_system.dart';
import 'package:material_ui/material_ui.dart';
import 'package:route_navigator/go_route_navigator.dart';

import '../../../../core/di/injection.dart';
import '../../../../generated/l10n.dart';
import '../../domain/onboarding_repository.dart';
import '../widgets/fusha_backdrop.dart';
import '../widgets/fusha_mark.dart';

class SplashPage extends StatefulWidget {
  const SplashPage({super.key});

  @override
  State<SplashPage> createState() => _SplashPageState();
}

class _SplashPageState extends State<SplashPage>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 2000),
  );
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    _run(AppMotion.shouldReduceMotion(context));
  }

  Future<void> _run(bool reduceMotion) async {
    final completed = getIt<OnboardingRepository>().isCompleted();
    if (reduceMotion) {
      _controller.value = 1;
    } else {
      await _controller.forward();
    }
    final next = await completed ? '/' : '/onboarding';
    if (mounted) getIt<GoRouteNavigator>().go(next);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Widget _lift(double begin, double end, Widget child) {
    return AnimatedBuilder(
      animation: _controller,
      child: child,
      builder: (context, child) {
        final t = segment(_controller.value, begin, end);
        return Opacity(
          opacity: t,
          child: Transform.translate(
            offset: Offset(0, (1 - t) * AppSpacing.lg),
            child: child,
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context);
    return Scaffold(
      body: FushaBackdrop(
        colors: sceneGradient(context, 0),
        child: SafeArea(
          child: Center(
            child: Column(
              mainAxisSize: .min,
              children: [
                FushaMark(progress: _controller, size: 176),
                const SizedBox(height: AppSpacing.xl),
                _lift(
                  0.45,
                  0.8,
                  AnimatedBuilder(
                    animation: _controller,
                    builder: (context, child) {
                      final x =
                          -0.3 +
                          1.6 *
                              segment(
                                _controller.value,
                                0.7,
                                1,
                                Curves.easeInOut,
                              );
                      final stops = [
                        (x - 0.25).clamp(0.0, 1.0),
                        x.clamp(0.0, 1.0),
                        (x + 0.25).clamp(0.0, 1.0),
                      ];
                      return ShaderMask(
                        shaderCallback: (bounds) => LinearGradient(
                          colors: [
                            Colors.white.withValues(alpha: 0.9),
                            Colors.white,
                            Colors.white.withValues(alpha: 0.9),
                          ],
                          stops: stops,
                        ).createShader(bounds),
                        child: child,
                      );
                    },
                    child: Text(
                      l10n.appTitle,
                      style: theme.textTheme.displayLarge?.copyWith(
                        color: Colors.white,
                        fontWeight: .w700,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: AppSpacing.sm),
                _lift(
                  0.6,
                  0.92,
                  Text(
                    l10n.splashTagline,
                    textAlign: .center,
                    style: theme.textTheme.titleMedium?.copyWith(
                      color: Colors.white,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

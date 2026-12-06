import 'package:design_system/design_system.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nerd/nerd.dart';
import 'package:route_navigator/go_route_navigator.dart';

import '../../../../core/di/injection.dart';
import '../../../../generated/l10n.dart';
import '../../application/onboarding_cubit.dart';
import '../../domain/onboarding_repository.dart';
import '../widgets/fusha_backdrop.dart';
import '../widgets/scene_art.dart';

class _Scene {
  const _Scene(this.kind, this.title, this.body);

  final SceneKind kind;
  final String Function(AppLocalizations) title;
  final String Function(AppLocalizations) body;
}

final _scenes = [
  _Scene(
    .discover,
    (l) => l.onboardingDiscoverTitle,
    (l) => l.onboardingDiscoverBody,
  ),
  _Scene(.book, (l) => l.onboardingBookTitle, (l) => l.onboardingBookBody),
  _Scene(.share, (l) => l.onboardingShareTitle, (l) => l.onboardingShareBody),
];

const _contentWidth = 560.0;

double _position(PageController pages) =>
    pages.hasClients && pages.position.hasContentDimensions
    ? pages.page ?? 0
    : 0;

List<Color> _blend(BuildContext context, double position) {
  final i = position.floor().clamp(0, _scenes.length - 1);
  final j = (i + 1).clamp(0, _scenes.length - 1);
  final t = position - i;
  final a = sceneGradient(context, i);
  final b = sceneGradient(context, j);
  return [Color.lerp(a[0], b[0], t)!, Color.lerp(a[1], b[1], t)!];
}

class OnboardingPage extends StatelessWidget {
  const OnboardingPage({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (_) => OnboardingCubit(
        getIt<OnboardingRepository>(),
        pageCount: _scenes.length,
      ),
      child: const _OnboardingView(),
    );
  }
}

class _OnboardingView extends StatefulWidget {
  const _OnboardingView();

  @override
  State<_OnboardingView> createState() => _OnboardingViewState();
}

class _OnboardingViewState extends State<_OnboardingView>
    with TickerProviderStateMixin {
  final PageController _pages = PageController();
  late final AnimationController _intro = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1300),
  );
  late final AnimationController _ambient = AnimationController(
    vsync: this,
    duration: const Duration(seconds: 9),
  );
  bool _finishing = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (AppMotion.shouldReduceMotion(context)) {
      _intro.value = 1;
      _ambient.stop();
    } else {
      if (_intro.status == .dismissed) _intro.forward();
      if (!_ambient.isAnimating) _ambient.repeat();
    }
  }

  @override
  void dispose() {
    _pages.dispose();
    _intro.dispose();
    _ambient.dispose();
    super.dispose();
  }

  Future<void> _finish() async {
    if (_finishing) return;
    _finishing = true;
    await context.read<OnboardingCubit>().complete();
    if (mounted) getIt<GoRouteNavigator>().go('/');
  }

  void _next() {
    final cubit = context.read<OnboardingCubit>();
    if (cubit.isLast) {
      _finish();
      return;
    }
    if (AppMotion.shouldReduceMotion(context)) {
      _pages.jumpToPage(cubit.state + 1);
      return;
    }
    _pages.nextPage(
      duration: AppMotionDurations.medium * 2,
      curve: AppMotionCurves.enter,
    );
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      body: AnimatedBuilder(
        animation: _pages,
        builder: (context, child) => FushaBackdrop(
          colors: _blend(context, _position(_pages)),
          child: child,
        ),
        child: Stack(
          fit: .expand,
          children: [
            PageView.builder(
              controller: _pages,
              itemCount: _scenes.length,
              onPageChanged: context.read<OnboardingCubit>().pageChanged,
              itemBuilder: (context, i) => _ScenePage(
                scene: _scenes[i],
                index: i,
                pages: _pages,
                intro: _intro,
                ambient: _ambient,
              ),
            ),
            SafeArea(
              child: Column(
                children: [
                  Align(
                    alignment: AlignmentDirectional.topEnd,
                    child: Padding(
                      padding: const .all(AppSpacing.sm),
                      child: _SkipButton(pages: _pages, onPressed: _finish),
                    ),
                  ),
                  const Spacer(),
                  Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(
                        maxWidth: _contentWidth,
                      ),
                      child: Padding(
                        padding: const .fromLTRB(
                          AppSpacing.xl,
                          0,
                          AppSpacing.xl,
                          AppSpacing.xl,
                        ),
                        child: Row(
                          children: [
                            _Dots(pages: _pages),
                            const SizedBox(width: AppSpacing.md),
                            Expanded(
                              child: Align(
                                alignment: AlignmentDirectional.centerEnd,
                                child: AnimatedBuilder(
                                  animation: _pages,
                                  builder: (context, _) =>
                                      BlocSelector<OnboardingCubit, int, bool>(
                                        selector: (page) =>
                                            page == _scenes.length - 1,
                                        builder: (context, last) => _CtaButton(
                                          label: last
                                              ? l10n.onboardingStart
                                              : l10n.onboardingNext,
                                          last: last,
                                          color: _blend(
                                            context,
                                            _position(_pages),
                                          ).last,
                                          onPressed: _next,
                                        ),
                                      ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ScenePage extends StatelessWidget {
  const _ScenePage({
    required this.scene,
    required this.index,
    required this.pages,
    required this.intro,
    required this.ambient,
  });

  final _Scene scene;
  final int index;
  final PageController pages;
  final Animation<double> intro;
  final Animation<double> ambient;

  Widget _lift(double t, double dx, Widget child) => Opacity(
    opacity: t.clamp(0.0, 1.0),
    child: Transform.translate(
      offset: Offset(dx, (1 - t.clamp(0.0, 1.0)) * AppSpacing.xl),
      child: child,
    ),
  );

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final ink = sceneGradient(context, index).last;
    final sign = Directionality.of(context) == TextDirection.rtl ? -1.0 : 1.0;
    final width = MediaQuery.sizeOf(context).width;

    return SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: _contentWidth),
          child: Padding(
            padding: const .fromLTRB(
              AppSpacing.xl,
              AppSpacing.massive,
              AppSpacing.xl,
              120,
            ),
            child: AnimatedBuilder(
              animation: Listenable.merge([pages, intro, ambient]),
              builder: (context, _) {
                final d = index - _position(pages);
                final near = (1 - d.abs()).clamp(0.0, 1.0);
                final i = intro.value;
                return Column(
                  crossAxisAlignment: .start,
                  children: [
                    Expanded(
                      child: LayoutBuilder(
                        builder: (context, box) => Center(
                          child: Opacity(
                            opacity: near,
                            child: Transform.translate(
                              offset: Offset(sign * d * width * 0.35, 0),
                              child: Transform.scale(
                                scale: 0.82 + 0.18 * near,
                                child: SizedBox.square(
                                  dimension: box.biggest.shortestSide,
                                  child: SceneArt(
                                    kind: scene.kind,
                                    reveal: segment(i, 0, 0.75) * near,
                                    ambient: ambient.value,
                                    ink: ink,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: AppSpacing.xl),
                    _lift(
                      segment(i, 0.3, 0.75) * near,
                      sign * d * width * 0.18,
                      Semantics(
                        header: true,
                        child: Text(
                          scene.title(l10n),
                          style: theme.textTheme.headlineLarge?.copyWith(
                            color: Colors.white,
                            fontWeight: .w700,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: AppSpacing.md),
                    _lift(
                      segment(i, 0.45, 0.9) * near,
                      sign * d * width * 0.28,
                      Text(
                        scene.body(l10n),
                        style: theme.textTheme.bodyLarge?.copyWith(
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ],
                );
              },
            ),
          ),
        ),
      ),
    );
  }
}

class _SkipButton extends StatelessWidget {
  const _SkipButton({required this.pages, required this.onPressed});

  final PageController pages;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return AnimatedBuilder(
      animation: pages,
      builder: (context, child) {
        final visible = (_scenes.length - 1 - _position(pages)).clamp(0.0, 1.0);
        if (visible == 0) return const SizedBox(height: 48);
        return ExcludeSemantics(
          excluding: visible < 0.5,
          child: IgnorePointer(
            ignoring: visible < 0.5,
            child: Opacity(opacity: visible, child: child),
          ),
        );
      },
      child: TextButton(
        onPressed: onPressed,
        style: TextButton.styleFrom(
          foregroundColor: Colors.white,
          backgroundColor: Colors.white.withValues(alpha: 0.14),
          minimumSize: const Size(48, 48),
          padding: const .symmetric(horizontal: AppSpacing.lg),
          shape: const StadiumBorder(),
        ),
        child: Text(l10n.onboardingSkip),
      ),
    );
  }
}

class _CtaButton extends StatefulWidget {
  const _CtaButton({
    required this.label,
    required this.last,
    required this.color,
    required this.onPressed,
  });

  final String label;
  final bool last;
  final Color color;
  final VoidCallback onPressed;

  @override
  State<_CtaButton> createState() => _CtaButtonState();
}

class _CtaButtonState extends State<_CtaButton> {
  bool _down = false;

  @override
  Widget build(BuildContext context) {
    final duration = AppMotion.duration(context, AppMotionDurations.fast);
    return Listener(
      onPointerDown: (_) => setState(() => _down = true),
      onPointerUp: (_) => setState(() => _down = false),
      onPointerCancel: (_) => setState(() => _down = false),
      child: AnimatedScale(
        scale: _down ? 0.96 : 1,
        duration: duration,
        curve: AppMotionCurves.enter,
        child: FilledButton(
          onPressed: widget.onPressed,
          style: FilledButton.styleFrom(
            backgroundColor: Colors.white,
            foregroundColor: widget.color,
            minimumSize: const Size(56, 56),
            padding: const .symmetric(horizontal: AppSpacing.xl),
            shape: const StadiumBorder(),
          ),
          child: Row(
            mainAxisSize: .min,
            children: [
              Flexible(
                child: AnimatedSwitcher(
                  duration: duration,
                  child: Text(
                    widget.label,
                    key: ValueKey(widget.label),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              Icon(
                widget.last ? Icons.check_rounded : Icons.arrow_forward_rounded,
                size: 20,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Dots extends StatelessWidget {
  const _Dots({required this.pages});

  final PageController pages;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return BlocBuilder<OnboardingCubit, int>(
      builder: (context, page) => Semantics(
        label: l10n.onboardingPageLabel(page + 1, _scenes.length),
        child: AnimatedBuilder(
          animation: pages,
          builder: (context, _) {
            final pos = _position(pages);
            return Row(
              children: [
                for (var i = 0; i < _scenes.length; i++)
                  Container(
                    margin: const EdgeInsetsDirectional.only(
                      end: AppSpacing.xs,
                    ),
                    height: 8,
                    width: 8 + 20 * (1 - (i - pos).abs()).clamp(0.0, 1.0),
                    decoration: BoxDecoration(
                      borderRadius: .circular(AppRadius.xs),
                      color: Colors.white.withValues(
                        alpha:
                            0.6 + 0.4 * (1 - (i - pos).abs()).clamp(0.0, 1.0),
                      ),
                    ),
                  ),
              ],
            );
          },
        ),
      ),
    );
  }
}

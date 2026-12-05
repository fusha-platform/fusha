import 'dart:async';

import 'package:design_system/design_system.dart';
import 'package:flutter/widgets.dart';
import 'package:nerd/nerd.dart';

/// The current season, kept fresh while the app stays open across a boundary.
final class SeasonCubit extends Cubit<AppSeason> with WidgetsBindingObserver {
  SeasonCubit({
    this.hemisphere = .north,
    DateTime Function() now = DateTime.now,
  }) : _now = now,
       super(AppSeason.of(now(), hemisphere: hemisphere)) {
    WidgetsBinding.instance.addObserver(this);
    _schedule();
  }

  final AppHemisphere hemisphere;
  final DateTime Function() _now;
  Timer? _timer;

  void refresh() {
    if (isClosed) return;
    emit(AppSeason.of(_now(), hemisphere: hemisphere));
    _schedule();
  }

  void _schedule() {
    _timer?.cancel();
    final now = _now();
    // A few seconds past midnight so the boundary day is already in effect.
    _timer = Timer(
      AppSeason.nextBoundary(now).difference(now) + const Duration(seconds: 5),
      refresh,
    );
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == .resumed) refresh();
  }

  @override
  Future<void> close() {
    _timer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    return super.close();
  }
}

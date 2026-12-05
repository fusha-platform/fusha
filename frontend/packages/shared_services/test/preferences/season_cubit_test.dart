import 'package:design_system/design_system.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_services/shared_services.dart';

void main() {
  test('nextBoundary returns the next season start, across the year end', () {
    expect(
      AppSeason.nextBoundary(DateTime(2026, 6, 21)),
      DateTime(2026, 9, 23),
    );
    expect(
      AppSeason.nextBoundary(DateTime(2026, 12, 21)),
      DateTime(2027, 3, 21),
    );
  });

  testWidgets('moves to the next season while the app stays open', (
    tester,
  ) async {
    var now = DateTime(2026, 9, 22, 23, 59);
    final cubit = SeasonCubit(now: () => now);
    expect(cubit.state, AppSeason.summer);
    now = now.add(const Duration(minutes: 2));
    await tester.pump(const Duration(minutes: 2));
    expect(cubit.state, AppSeason.autumn);
    await cubit.close();
  });

  testWidgets('follows the configured hemisphere', (tester) async {
    final cubit = SeasonCubit(
      hemisphere: .south,
      now: () => DateTime(2026, 7, 1),
    );
    expect(cubit.state, AppSeason.winter);
    await cubit.close();
  });
}

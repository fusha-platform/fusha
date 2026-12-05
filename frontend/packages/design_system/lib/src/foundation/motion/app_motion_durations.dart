abstract final class AppMotionDurations {
  AppMotionDurations._();

  /// Quick feedback: buttons and small interactions.
  static const Duration fast = .new(milliseconds: 150);

  /// Standard transitions: loading and error states.
  static const Duration normal = .new(milliseconds: 200);

  /// Page transitions and larger UI changes.
  static const Duration medium = .new(milliseconds: 250);

  /// Delay between consecutive list items.
  static const Duration stagger = .new(milliseconds: 40);

  /// One shimmer sweep for skeleton loading.
  static const Duration shimmer = .new(milliseconds: 1200);
}

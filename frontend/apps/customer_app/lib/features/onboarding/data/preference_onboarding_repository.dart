import 'package:shared_services/shared_services.dart';

import '../domain/onboarding_repository.dart';

final class PreferenceOnboardingRepository implements OnboardingRepository {
  const PreferenceOnboardingRepository(this._store);

  static const storageKey = 'fusha.onboarding.completed';

  final PreferenceStore _store;

  @override
  Future<bool> isCompleted() async {
    try {
      return await _store.read(storageKey) == 'true';
    } on Object {
      return false;
    }
  }

  @override
  Future<void> markCompleted() async {
    try {
      await _store.write(storageKey, 'true');
    } on Object {
      // Onboarding may be shown again next launch; nothing else depends on the flag.
    }
  }
}

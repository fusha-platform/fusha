import 'package:nerd/nerd.dart';

import '../domain/onboarding_repository.dart';

class OnboardingCubit extends Cubit<int> {
  OnboardingCubit(this._repository, {required this.pageCount}) : super(0);

  final OnboardingRepository _repository;
  final int pageCount;

  bool get isLast => state == pageCount - 1;

  void pageChanged(int page) {
    if (page >= 0 && page < pageCount && page != state) emit(page);
  }

  Future<void> complete() => _repository.markCompleted();
}

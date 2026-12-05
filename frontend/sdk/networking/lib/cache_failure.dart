import 'package:nerd/nerd.dart';

abstract class CacheFailure extends Failure {
  const CacheFailure({required super.key, required super.title, required super.message});
}

class NoCacheFailure extends CacheFailure {
  const NoCacheFailure()
      : super(
          key: 1002,
          title: 'no_cache',
          message: '',
        );
}

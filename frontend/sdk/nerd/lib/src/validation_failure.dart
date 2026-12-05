import '../nerd.dart';

class ValidationFailure extends Failure {
  const ValidationFailure({
    required super.message,
  }) : super(
          key: 1,
          title: 'validation_failure',
        );
}

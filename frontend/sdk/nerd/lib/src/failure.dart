import 'package:nerd/nerd.dart';

abstract class Failure extends Equatable implements Exception {
  final int key;
  final String title;
  final String message;
  final dynamic data;

  const Failure({
    required this.key,
    required this.title,
    required this.message,
    this.data,
  });

  @override
  List<Object> get props => [
        key,
        title,
        message,
        data,
      ];
}

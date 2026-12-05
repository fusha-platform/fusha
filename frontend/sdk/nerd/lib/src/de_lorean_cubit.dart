import 'dart:collection';

import 'package:bloc/bloc.dart';
import 'package:equatable/equatable.dart';

part 'change_stack.dart';

part 'de_lorean_bloc.dart';

/// {@template de_lorean_cubit}
/// A specialized [Cubit] which supports `undo` and `redo` operations.
///
/// [DeLoreanCubit] accepts an optional `limit` which determines
/// the max size of the history. It defaults to 0, which records nothing,
/// so undo/redo only work when a positive `limit` is passed.
///
/// A custom [DeLoreanCubit] can be created by extending [DeLoreanCubit].
///
/// ```dart
/// class CounterCubit extends DeLoreanCubit<int> {
///   CounterCubit() : super(0, limit: 10);
///
///   void increment() => emit(state + 1);
/// }
/// ```
///
/// Then the built-in `undo` and `redo` operations can be used.
///
/// ```dart
/// final cubit = CounterCubit();
///
/// cubit.increment();
/// print(cubit.state); // 1
///
/// cubit.undo();
/// print(cubit.state); // 0
///
/// cubit.redo();
/// print(cubit.state); // 1
/// ```
///
/// The undo/redo history can be destroyed at any time by calling `clear`.
///
/// See also:
///
/// * [Cubit] for information about the [DeLoreanCubit] superclass.
///
/// {@endtemplate}
abstract class DeLoreanCubit<State extends DeLoreanState> extends Cubit<State> with DeLoreanCubitMixin<State> {
  /// {@macro de_lorean_cubit}
  DeLoreanCubit(super.state, {int limit = 0}) : _limit = limit;

  final int _limit;

  @override
  int get historyLimit => _limit;
}

/// A mixin which enables `undo` and `redo` operations
/// for [Cubit] classes.
mixin DeLoreanCubitMixin<State extends DeLoreanState> on Cubit<State> {
  late final _changeStack = ChangeStack<State>(limit: historyLimit);

  /// Max number of changes kept for undo; 0 (the default) disables history.
  int get historyLimit => 0;

  @override
  void emit(State state) {
    if (state != this.state) {
      _changeStack.add(DeLoreanChange<State>(
        this.state,
        state,
        () => super.emit(state),
        (val) => super.emit(val),
      ));
    }
    super.emit(state);
  }

  @override
  Future<void> close() {
    _changeStack.clear();
    return super.close();
  }

  /// Undo the last change.
  void undo() => _changeStack.undo();

  /// Redo the previous change.
  void redo() => _changeStack.redo();

  /// Checks whether the undo/redo stack is empty.
  bool get canUndo => _changeStack.canUndo;

  /// Checks whether the undo/redo stack is at the current change.
  bool get canRedo => _changeStack.canRedo;

  /// Clear undo/redo history.
  void clearHistory() => _changeStack.clear();
}

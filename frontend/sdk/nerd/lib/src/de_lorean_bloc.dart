part of 'de_lorean_cubit.dart';

/// {@template de_lorean_event}
/// Base event class for all [DeLoreanBloc] events.
/// {@endtemplate}
abstract class DeLoreanEvent extends Equatable {
  const DeLoreanEvent();
}

/// {@template de_lorean_event}
/// Base state class for all [DeLoreanBloc] states.
/// {@endtemplate}
abstract class DeLoreanState extends Equatable {
  const DeLoreanState();
}

/// Notifies a [DeLoreanBloc] of a Redo.
class _Redo extends DeLoreanEvent {
  @override
  String toString() => 'Redo';

  @override
  List<Object?> get props => [];
}

/// Notifies a [DeLoreanBloc] of an Undo.
class _Undo extends DeLoreanEvent {
  @override
  String toString() => 'Undo';

  @override
  List<Object?> get props => [];
}

/// {@template replay_bloc}
/// A specialized [Bloc] which supports `undo` and `redo` operations.
///
/// [DeLoreanBloc] accepts an optional `limit` which determines
/// the max size of the history. It defaults to 0, which records nothing,
/// so undo/redo only work when a positive `limit` is passed.
///
/// A custom [DeLoreanBloc] can be created by extending [DeLoreanBloc].
///
/// ```dart
/// abstract class CounterEvent {}
/// class CounterIncrementPressed extends CounterEvent {}
///
/// class CounterBloc extends DeLoreanBloc<CounterEvent, int> {
///   CounterBloc() : super(0, limit: 10) {
///     on<CounterIncrementPressed>((event, emit) => emit(state + 1));
///   }
/// }
/// ```
///
/// Then the built-in `undo` and `redo` operations can be used.
///
/// ```dart
/// final bloc = CounterBloc();
///
/// bloc.add(CounterIncrementPressed());
///
/// bloc.undo();
///
/// bloc.redo();
/// ```
///
/// The undo/redo history can be destroyed at any time by calling `clear`.
///
/// See also:
///
/// * [Bloc] for information about the [DeLoreanBloc] superclass.
///
/// {@endtemplate}
abstract class DeLoreanBloc<Event extends DeLoreanEvent, State extends DeLoreanState> extends Bloc<Event, State>
    with DeLoreanBlocMixin<Event, State> {
  /// {@macro replay_bloc}
  DeLoreanBloc(super.state, {int limit = 0}) : _limit = limit;

  final int _limit;

  @override
  int get historyLimit => _limit;
}

/// A mixin which enables `undo` and `redo` operations
/// for [Bloc] classes.
mixin DeLoreanBlocMixin<Event extends DeLoreanEvent, State extends DeLoreanState> on Bloc<Event, State> {
  // ignore: deprecated_member_use
  final _blocObserver = Bloc.observer;
  late final _changeStack = ChangeStack<State>(limit: historyLimit);

  /// Max number of changes kept for undo; 0 (the default) disables history.
  int get historyLimit => 0;

  BlocObserver get _observer => _blocObserver;

  @override
  // ignore: must_call_super
  void onTransition(covariant Transition<DeLoreanEvent, DeLoreanState> transition) {
    // ignore: invalid_use_of_protected_member
    _observer.onTransition(this, transition);
  }

  @override
  // ignore: must_call_super
  void onEvent(covariant DeLoreanEvent event) {
    // ignore: invalid_use_of_protected_member
    _observer.onEvent(this, event);
  }

  @override
  void emit(State state) {
    if (state != this.state) _recordChange(state);
    // ignore: invalid_use_of_visible_for_testing_member
    super.emit(state);
  }

  void _recordChange(State state) {
    _changeStack.add(DeLoreanChange<State>(
      this.state,
      state,
      () {
        final event = _Redo();
        onEvent(event);
        onTransition(Transition(
          currentState: this.state,
          event: event,
          nextState: state,
        ));
        // ignore: invalid_use_of_visible_for_testing_member
        super.emit(state);
      },
      (val) {
        final event = _Undo();
        onEvent(event);
        onTransition(Transition(
          currentState: this.state,
          event: event,
          nextState: val,
        ));
        // ignore: invalid_use_of_visible_for_testing_member
        super.emit(val);
      },
    ));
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

  /// Checks wether the undo/redo stack is at the current change.
  bool get canRedo => _changeStack.canRedo;

  /// Clear undo/redo history.
  void clearHistory() => _changeStack.clear();
}

part of 'de_lorean_cubit.dart';

typedef Predicate<T> = bool Function(T);

/// Undo/redo history owned by a single bloc or cubit.
///
/// Holds at most [limit] changes; the oldest is dropped when full.
/// A [limit] of 0 records nothing.
class ChangeStack<T> {
  ChangeStack({this.limit = 0});

  final int limit;

  final Queue<DeLoreanChange<T>> history = ListQueue();
  final Queue<DeLoreanChange<T>> redos = ListQueue();

  bool get canRedo => redos.isNotEmpty;

  bool get canUndo => history.isNotEmpty;

  void add(DeLoreanChange<T> change) {
    if (limit <= 0) return;

    history.addLast(change);
    if (history.length > limit) history.removeFirst();
    redos.clear();
  }

  void clear() {
    history.clear();
    redos.clear();
  }

  void redo() {
    if (canRedo) {
      final change = redos.removeFirst();
      history.addLast(change);
      return change.execute();
    }
  }

  void undo() {
    if (canUndo) {
      final change = history.removeLast();
      redos.addFirst(change);
      return change.undo();
    }
  }
}

class DeLoreanChange<T> extends Change<T> {
  const DeLoreanChange(
    currentState,
    nextState,
    this._execute,
    this._undo,
  ) : super(
          currentState: currentState,
          nextState: nextState,
        );

  final void Function() _execute;
  final void Function(T oldValue) _undo;

  void execute() => _execute();

  void undo() => _undo(super.currentState);
}

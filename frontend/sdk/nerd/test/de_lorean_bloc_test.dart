import 'package:flutter_test/flutter_test.dart';
import 'package:nerd/nerd.dart';

class _Increment extends DeLoreanEvent {
  const _Increment();

  @override
  List<Object?> get props => [];
}

class _Count extends DeLoreanState {
  const _Count(this.value);

  final int value;

  @override
  List<Object?> get props => [value];
}

class _CounterBloc extends DeLoreanBloc<_Increment, _Count> {
  _CounterBloc({super.limit}) : super(const _Count(0)) {
    on<_Increment>((event, emit) => emit(_Count(state.value + 1)));
  }
}

Future<void> _increment(_CounterBloc bloc, int times) async {
  for (var i = 0; i < times; i++) {
    bloc.add(const _Increment());
    await pumpEventQueue();
  }
}

void main() {
  test('default limit records no history', () async {
    final bloc = _CounterBloc();
    await _increment(bloc, 3);

    expect(bloc.state.value, 3);
    expect(bloc.canUndo, isFalse);
    await bloc.close();
  });

  test('history is capped at limit, oldest dropped', () async {
    final bloc = _CounterBloc(limit: 2);
    await _increment(bloc, 5);

    bloc.undo();
    bloc.undo();
    expect(bloc.state.value, 3);
    expect(bloc.canUndo, isFalse);

    bloc.redo();
    expect(bloc.state.value, 4);
    await bloc.close();
  });

  test('each bloc owns its history', () async {
    final a = _CounterBloc(limit: 5);
    final b = _CounterBloc(limit: 5);
    await _increment(a, 2);
    await _increment(b, 1);

    a.undo();
    expect(a.state.value, 1);
    expect(b.state.value, 1);
    expect(b.canUndo, isTrue);
    await a.close();
    await b.close();
  });

  test('close clears history', () async {
    final bloc = _CounterBloc(limit: 5);
    await _increment(bloc, 2);
    await bloc.close();

    expect(bloc.canUndo, isFalse);
  });
}

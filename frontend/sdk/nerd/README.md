# nerd

The state-management base shared across the apps: `DeLoreanBloc` with optional undo/redo, the `Failure` type every layer returns, and one import for the bloc stack.

`package:nerd/nerd.dart` re-exports `bloc`, `flutter_bloc`, `equatable` and `dartz` (without `State`), so app code imports only `nerd`.

## DeLoreanBloc

Every bloc extends `DeLoreanBloc`, every event extends `DeLoreanEvent`, and every state extends `DeLoreanState`. Events and states are `Equatable`.

```dart
class CounterBloc extends DeLoreanBloc<CounterEvent, CounterState> {
  CounterBloc() : super(const CounterState()) {
    on<CounterIncremented>((event, emit) => emit(state.copyWith(value: state.value + 1)));
  }
}
```

`DeLoreanCubit` exists for undo/redo parity, but the apps' convention is blocs only.

### Undo and redo

Each bloc keeps its own history, and it's off by default.

| Behaviour             | Detail                                                                 |
| --------------------- | ---------------------------------------------------------------------- |
| `limit` (constructor) | The maximum number of changes kept. `0`, the default, records nothing. |
| When full             | The oldest change is dropped.                                          |
| Equal states          | Not recorded, so emitting the same state twice adds nothing.           |
| A new change          | Clears the redo stack.                                                 |
| `close()`             | Clears the history.                                                    |

```dart
class FormBloc extends DeLoreanBloc<FormEvent, FormState> {
  FormBloc() : super(const FormState(), limit: 20);
}

bloc.undo();
bloc.redo();
bloc.canUndo;
bloc.canRedo;
bloc.clearHistory();
bloc.historyLimit; // 20
```

Only pass a `limit` when a screen actually offers undo. Each recorded change holds two full states, and with `0` a bloc holds no past states in memory.

## Failure

`Failure` (key, title, message, optional data) is the error type of `Either<Failure, T>` across data sources, repos and blocs. It implements `Exception`, so it can also be thrown.

- `ValidationFailure` (key 1) is for input checks.
- The network failures (`RemoteFailure` and its subclasses) live in the `networking` package.

## Tests

```sh
cd sdk/nerd && flutter test
```

They cover the default of no history, the cap at `limit`, separate histories per bloc, and clearing on close.

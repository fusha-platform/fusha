## Unreleased

- Undo/redo history belongs to each bloc or cubit instead of one global stack shared by all of them.
- `limit` is honoured, and its default of `0` records nothing. When the history is full, the oldest change is dropped.
- Emitting a state equal to the current one is not recorded.
- `close()` clears the history. `historyLimit` exposes the limit.

## 0.0.1

- Initial release.

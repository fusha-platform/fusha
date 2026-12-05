## Unreleased

* Retry policy: a mutation is retried only on a connect timeout. GET, HEAD and OPTIONS are also retried on transient failures. At most 3 retries, with 1 s, 2 s and 4 s backoff.
* `post(idempotent: true)` marks a POST that is safe to send twice, so it keeps the same retries as a GET.
* Multipart uploads get a 2-minute send timeout by default.
* Cancellation: every method takes a `CancelToken`, and a cancelled call throws `CancelledFailure` (key 126).
* `removeHeader`.
* `RedirectFailure` moves from key 124, which it shared with `ConflictFailure`, to 127.

## 0.0.1

* Initial release.

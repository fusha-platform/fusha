# networking

The HTTP layer shared across the apps. `APIClient` wraps Dio with the timeouts, retry policy, cancellation and error mapping every call gets. Callers receive either a `Response` or a thrown `RemoteFailure`, never a raw `DioException`.

Import `package:networking/exports.dart`. It also re-exports `dio` and `dio_smart_retry`; `exports_http.dart` adds `http` and `socket_io_client`.

## APIClient

```dart
final client = APIClient(baseURL: 'https://api.example.com/', defaultHeader: {'Content-Type': 'application/json'})
  ..addInterceptor(interceptor: trackingInterceptor);

client.updateHeaders(headers: {'Authorization': 'Bearer $token'});
client.removeHeader(key: 'Authorization');
```

Each app registers its clients once in DI and hands them to its data sources. A data source never builds its own client.

| Method | Signature |
| --- | --- |
| `get` | `(path, {queryParameters, options, cancelToken})` |
| `post` | `(path, {body, formDataIsEnabled, idempotent, queryParameters, options, cancelToken})` |
| `put` / `patch` | `(path, {body, formDataIsEnabled, queryParameters, options, cancelToken})` |
| `delete` | `(path, {body, queryParameters, options, cancelToken})` |
| `fetch` | `(requestOptions)`, a raw re-send through every interceptor, used by `TokenRefreshInterceptor` |

### Timeouts

| Phase | Limit |
| --- | --- |
| Connect | 15 s |
| Send | 15 s, or 2 min for multipart uploads (`formDataIsEnabled: true`) unless `options` sets its own |
| Receive | 30 s |

### Retry policy

A request is retried only when sending it again cannot apply a change twice.

| Request | Retried on |
| --- | --- |
| Any method | Connect timeout, since the request never reached the server |
| `GET`, `HEAD`, `OPTIONS` | Any timeout or connection error, plus the statuses in `dio_smart_retry`'s `defaultRetryableStatuses`: 408, 429, 500, 502, 503 and 504, along with gateway codes such as 520 to 527 |
| `POST` sent with `idempotent: true` | Same as `GET` |
| Any other `POST`, `PUT`, `PATCH`, `DELETE` | Connect timeout only |
| Multipart upload | Never by this policy, because a file stream can only be read once. The token-refresh retry below clones the files instead |
| `options.disableRetry = true` | Never |

There are at most 3 retries, waiting 1 s, 2 s and then 4 s.

Mark a `POST` that is safe to send twice so it keeps its retries: one that only reads, or one where a repeat leaves the same result (login, token refresh, mark-as-read).

```dart
final response = await client.post('api/jaywalk/protests/$id/validate_access_code', body: body, idempotent: true);
```

Never pass `idempotent: true` on a request that creates something. A retry after a lost response would create it twice.

### Token refresh

`TokenRefreshInterceptor` (`package:networking/dio/token_refresh_interceptor.dart`) is added by the app after its own interceptors:

- Before a request leaves, if `isTokenExpired()` says the access token is stale, it refreshes first.
- A 401 from any endpoint other than the token endpoints (`auth/refresh`, `auth/token`, `user/login`, `user/register`) refreshes and re-sends the request once.
- Concurrent requests share one refresh.
- A multipart body is rebuilt for the re-send by cloning each `MultipartFile` kept in `extra['_formBody']`. A file built from a one-shot stream can't be cloned, so that request fails loudly instead of being sent without its file.

### Cancellation

Pass a `CancelToken` to any method and call `cancel()` when nobody needs the answer anymore. The call then throws `CancelledFailure`. Its message is empty because it is never meant to be shown: a bloc that cancels should ignore it, and `CustomToastMessage` (picasso) skips empty messages.

```dart
final token = CancelToken();
final response = client.get('api/jaywalk/protests', cancelToken: token);
// The screen closed:
token.cancel();
```

## Errors

There are two sources of failures:

- A Dio error, for example a timeout or a 4xx/5xx status.
- A 2xx response whose body still reports an error, through a non-empty `error` field, `ConflictException`, or a `statusCode` of 400 or above inside the body.

Both map to the same classes. `parseErrorMessage` builds the message: it prefers the body's `message`, `error` or `detail`, walks nested maps and lists (Django field errors), decodes JSON strings, and skips HTML error pages. When nothing usable is left, the message is the localized `unknown_error`.

| Failure | Key | When |
| --- | --- | --- |
| `UnknownFailure` | -1 | Anything not listed below |
| `OperationFailure` | 100 | GraphQL operation error |
| `LinkFailure` | 101 | GraphQL link error |
| `GeneralFailure` | 110 | Raised by app code |
| `FetchDataFailure` | 120 | Connect, send or receive timeout |
| `BadRequestFailure` | 121 | 400 |
| `UnauthorizedFailure` | 122 | 401, 403 |
| `NotFoundFailure` | 123 | 404 |
| `ConflictFailure` | 124 | 409. `ConflictFailure.fromVisitConflict` when the body lists clashing visits |
| `InternalServerErrorFailure` | 125 | 5xx |
| `CancelledFailure` | 126 | The caller cancelled through its `CancelToken` |
| `RedirectFailure` | 127 | 301 in a response body |
| `InternetFailure` | 1001 | A connection error, or a socket failure underneath an unknown one |
| `NoCacheFailure` | 1002 | Nothing cached |

Keys must stay unique. Take the next free number when adding a failure.

## Also in the package

- `cloudinary/`: media upload helpers.
- `google_drive/`: Drive file access through `googleapis`.
- `http_client.dart`: a plain `http` client with its own simple retry loop. Prefer `APIClient` for backend calls.

## Tests

```sh
cd sdk/networking && flutter test
```

They cover the retry decision for each method and failure, `idempotent` POSTs, and cancellation.

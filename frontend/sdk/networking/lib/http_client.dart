import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:networking/exports.dart';
import 'package:nerd/nerd.dart';

class HttpClient {
  final String baseURL;
  final Map<String, String> defaultHeaders;
  final http.Client _clientHttp = http.Client();

  HttpClient({
    required this.baseURL,
    this.defaultHeaders = const {},
  });

  // Converts exceptions to known failures
  Failure toFailure(Object? e) {
    if (e is GeneralFailure) {
      return GeneralFailure(messageData: e.messageData);
    }
    return UnknownFailure(messageData: e.runtimeType.toString());
  }

  // Method to update headers
  void updateHeaders({required Map<String, String> headers}) {
    defaultHeaders.addAll(headers);
  }

  // GET method
  Future<http.Response> get(
    String path, {
    Map<String, String>? queryParameters,
    Map<String, String>? headers,
  }) async {
    try {
      final uri = Uri.parse('$baseURL$path').replace(queryParameters: queryParameters);
      final response = await _clientHttp.get(
        uri,
        headers: {...defaultHeaders, ...?headers},
      );

      _checkResponseForErrors(response);

      return response;
    } on RemoteFailure {
      // Re-throw RemoteFailure exceptions from _checkResponseForErrors as-is
      rethrow;
    } catch (e) {
      throw toFailure(e); // Handling all other errors
    }
  }

  // POST method with support for form-data (multipart)
  Future<http.Response> post(
    String path, {
    Map<String, String>? headers,
    dynamic body,
    Map<String, String>? queryParameters,
    bool formDataIsEnabled = false,
    List<http.MultipartFile>? files,
  }) async {
    try {
      final uri = Uri.parse('$baseURL$path').replace(queryParameters: queryParameters);

      if (formDataIsEnabled) {
        var request = http.MultipartRequest('POST', uri)
          ..headers.addAll({...defaultHeaders, ...?headers})
          ..fields.addAll(body ?? {});

        if (files != null) {
          for (var file in files) {
            request.files.add(file);
          }
        }

        var streamedResponse = await request.send();
        var response = await http.Response.fromStream(streamedResponse);

        _checkResponseForErrors(response);

        return response;
      } else {
        var response = await _clientHttp.post(
          uri,
          headers: {...defaultHeaders, ...?headers},
          body: body is Map ? jsonEncode(body) : body,
        );

        _checkResponseForErrors(response);

        return response;
      }
    } on RemoteFailure {
      // Re-throw RemoteFailure exceptions from _checkResponseForErrors as-is
      rethrow;
    } catch (e) {
      throw toFailure(e);
    }
  }

  // PUT method
  Future<http.Response> put(
    String path, {
    dynamic body,
    Map<String, String>? queryParameters,
    Map<String, String>? headers,
  }) async {
    try {
      final uri = Uri.parse('$baseURL$path').replace(queryParameters: queryParameters);
      final response = await _clientHttp.put(
        uri,
        headers: {...defaultHeaders, ...?headers},
        body: body is Map ? jsonEncode(body) : body,
      );

      _checkResponseForErrors(response);

      return response;
    } on RemoteFailure {
      // Re-throw RemoteFailure exceptions from _checkResponseForErrors as-is
      rethrow;
    } catch (e) {
      throw toFailure(e);
    }
  }

  // DELETE method
  Future<http.Response> delete(
    String path, {
    dynamic body,
    Map<String, String>? queryParameters,
    Map<String, String>? headers,
  }) async {
    try {
      final uri = Uri.parse('$baseURL$path').replace(queryParameters: queryParameters);
      final response = await _clientHttp.delete(
        uri,
        headers: {...defaultHeaders, ...?headers},
        body: body is Map ? jsonEncode(body) : body,
      );

      _checkResponseForErrors(response);
      return response;
    } on RemoteFailure {
      // Re-throw RemoteFailure exceptions from _checkResponseForErrors as-is
      rethrow;
    } catch (e) {
      throw toFailure(e);
    }
  }

  void _checkResponseForErrors(http.Response response) {
    if (response.body.isEmpty) return;

    Map<String, dynamic> data;
    try {
      data = jsonDecode(response.body) as Map<String, dynamic>;
    } catch (_) {
      return; // Not JSON, skip API-level error checking
    }

    final bool hasError = data['error'] != null && data['error'].toString().isNotEmpty;
    final bool hasErrorMessage = data['message'] != null && data['message'].toString().isNotEmpty;
    final int errorStatusCode = response.statusCode;

    if (hasError || hasErrorMessage) {
      final errorMessage = data['error']?.toString() ?? data['message']?.toString() ?? 'Unknown error';

      switch (errorStatusCode) {
        case 200:
        case 201:
          throw GeneralFailure(
            messageData: errorMessage,
            data: data,
          );
        case 400:
          throw BadRequestFailure(
            message: errorMessage,
            data: data,
          );
        case 401:
        case 403:
          throw UnauthorizedFailure(
            message: errorMessage,
            data: data,
          );
        case 404:
          throw NotFoundFailure(
            message: errorMessage,
            data: data,
          );
        case 409:
          if (data['data'] is List &&
              (data['data'] as List).isNotEmpty &&
              (data['data'] as List).first is Map<String, dynamic> &&
              ((data['data'] as List).first as Map<String, dynamic>).containsKey('visitDate')) {
            throw ConflictFailure.fromVisitConflict(
              message: errorMessage,
              conflictData: data['data'] as List<dynamic>,
            );
          }
          throw ConflictFailure(
            message: errorMessage,
            data: data,
          );
        default:
          if (errorStatusCode >= 500) {
            throw InternalServerErrorFailure(
              message: errorMessage,
              data: data,
            );
          } else {
            throw UnknownFailure(messageData: errorMessage, data: data);
          }
      }
    }
  }

  // Optional: Retry logic can be added here manually or using a library like `retry`
  Future<http.Response> retryRequest(
    Future<http.Response> Function() request, {
    int retries = 3,
    Duration delay = const Duration(seconds: 2),
  }) async {
    int attempt = 0;
    while (attempt < retries) {
      try {
        return await request();
      } catch (e) {
        attempt++;
        if (attempt >= retries) {
          rethrow;
        }
        await Future.delayed(delay);
      }
    }
    throw Exception('Request failed after $retries attempts');
  }
}

import 'dart:convert';

import 'package:localization/generated/l10n.dart';
import 'package:nerd/nerd.dart';
import 'package:networking/model/visit_conflict.dart';

String? parseErrorMessage(dynamic data) {
  if (data is Map) {
    for (final key in const ['message', 'error', 'detail']) {
      final preferred = _collectMessages(data[key]);
      if (preferred.isNotEmpty) return preferred.join('\n');
    }
  }
  final messages = _collectMessages(data);
  return messages.isEmpty ? null : messages.join('\n');
}

Set<String> _collectMessages(dynamic node) {
  if (node is Map) return node.values.expand(_collectMessages).toSet();
  if (node is List) return node.expand(_collectMessages).toSet();
  if (node is! String) return {};

  final text = node.trim();
  if (text.isEmpty || text.startsWith('<')) return {}; // empty, or Django's HTML 500 page
  if (text.startsWith('{') || text.startsWith('[')) {
    try {
      return _collectMessages(jsonDecode(text));
    } on FormatException {
      return {text};
    }
  }
  return {text};
}

abstract class RemoteFailure extends Failure {
  const RemoteFailure({
    required super.key,
    required super.title,
    required super.message,
    super.data,
  });
}

class InternetFailure extends RemoteFailure {
  InternetFailure()
      : super(
          key: 1001,
          title: 'check_connection_try_again',
          message: Translate.current.no_internet_connection,
        );
}

class UnknownFailure extends RemoteFailure {
  final String messageData;

  factory UnknownFailure.fromDynamic(dynamic errorData, {dynamic data}) {
    return UnknownFailure(
      messageData: _parseMessage(errorData),
      data: data,
    );
  }

  const UnknownFailure({
    this.messageData = '',
    super.data,
  }) : super(
          key: -1,
          title: 'unknown_error',
          message: messageData,
        );

  static String _parseMessage(dynamic errorData) {
    if (errorData == null) return 'Unknown error';

    if (errorData is String) return errorData;

    if (errorData is List) {
      return errorData.map((e) => e.toString()).join(', ');
    }

    if (errorData is Map) {
      if (errorData.containsKey('message')) {
        return _parseMessage(errorData['message']);
      }
      return errorData.values.map((e) => e.toString()).join(', ');
    }

    return errorData.toString();
  }
}

class GeneralFailure extends RemoteFailure {
  final String messageData;

  const GeneralFailure({
    required this.messageData,
    super.data,
  }) : super(
          key: 110,
          title: 'failure',
          message: messageData,
        );
}

abstract class GraphQlFailure extends RemoteFailure {
  const GraphQlFailure({required super.key, required super.title, required super.message});
}

class OperationFailure extends GraphQlFailure {
  final String messageData;

  const OperationFailure({this.messageData = 'OperationFailure'})
      : super(
          key: 100,
          title: 'operation_failure',
          message: messageData,
        );
}

class LinkFailure extends GraphQlFailure {
  final String messageData;

  const LinkFailure({this.messageData = 'LinkFailure'})
      : super(
          key: 101,
          title: 'operation_failure',
          message: messageData,
        );
}

/// The caller cancelled the request through its `CancelToken`. Not a user-facing error.
class CancelledFailure extends RemoteFailure {
  const CancelledFailure()
      : super(
          key: 126,
          title: 'request_cancelled',
          message: '',
        );
}

class FetchDataFailure extends RemoteFailure {
  const FetchDataFailure({required super.message})
      : super(
          key: 120,
          title: 'Error During Communication',
        );
}

class BadRequestFailure extends RemoteFailure {
  const BadRequestFailure({
    required super.message,
    super.data,
  }) : super(
          key: 121,
          title: 'Bad Request',
        );
}

class UnauthorizedFailure extends RemoteFailure {
  const UnauthorizedFailure({
    required super.message,
    super.data,
  }) : super(
          key: 122,
          title: 'Unauthorized',
        );
}

class NotFoundFailure extends RemoteFailure {
  const NotFoundFailure({
    required super.message,
    super.data,
  }) : super(
          key: 123,
          title: 'Requested Info Not Found',
        );
}

class ConflictFailure extends RemoteFailure {
  final VisitConflict? visitConflict;

  const ConflictFailure({
    required super.message,
    super.data,
    this.visitConflict,
  }) : super(
          key: 124,
          title: 'Conflict Occurred',
        );

  factory ConflictFailure.fromVisitConflict({
    required String message,
    required List<dynamic> conflictData,
  }) {
    try {
      final List<VisitConflict> conflicts = [];
      for (var item in conflictData) {
        if (item is Map<String, dynamic>) {
          conflicts.add(VisitConflict.fromJson(item));
        }
      }
      return ConflictFailure(
        message: message,
        data: conflicts,
        visitConflict: conflicts.isNotEmpty ? conflicts.first : null,
      );
    } catch (e) {
      return ConflictFailure(
        message: message,
        data: null,
      );
    }
  }
}

class RedirectFailure extends RemoteFailure {
  const RedirectFailure({
    required super.message,
    super.data,
  }) : super(
          key: 127,
          title: 'Redirection',
        );
}

class InternalServerErrorFailure extends RemoteFailure {
  const InternalServerErrorFailure({
    required super.message,
    super.data,
  }) : super(
          key: 125,
          title: 'Internal Server Error',
        );
}

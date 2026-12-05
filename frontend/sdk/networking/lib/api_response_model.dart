class ApiResponse<T> {
  final String? message;
  final String? error;
  final T? data;
  final bool isSuccess;

  ApiResponse({
    this.message,
    this.error,
    this.data,
    required this.isSuccess,
  });

  factory ApiResponse.fromJson(
    Map<String, dynamic> json,
    T Function(dynamic)? fromJsonT,
  ) {
    // Check if response contains error
    if (json.containsKey('error') || (json.containsKey('message') && json['data'] == null)) {
      return ApiResponse<T>(
        message: json['message'],
        error: json['error'],
        isSuccess: false,
      );
    }

    // If it's a successful response with data
    T? parsedData;
    if (fromJsonT != null && json['data'] != null) {
      parsedData = fromJsonT(json['data']);
    } else if (fromJsonT != null && json is List) {
      // If the response is directly a list
      parsedData = fromJsonT(json);
    }

    return ApiResponse<T>(
      data: parsedData,
      isSuccess: true,
    );
  }
}

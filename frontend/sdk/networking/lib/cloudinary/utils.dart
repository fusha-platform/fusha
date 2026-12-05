import 'dart:convert';
import 'dart:developer';
import 'package:crypto/crypto.dart';

class Utils {
  final List<String> excludeKeys = [
    'resource_type',
    'unsigned',
    'filename',
    'cloud_name',
    'api_key',
  ];

  // String generateSignature({required Map<String, dynamic> params, required String apiSecret}) {
  //   // Remove null or unnecessary parameters
  //   params.removeWhere((key, value) => value == null || ['file', 'resource_type'].contains(key));

  //   // Sort keys alphabetically
  //   final sortedKeys = params.keys.toList()..sort();

  //   // Create the string to sign
  //   final String toSign = sortedKeys.map((key) => '$key=${params[key]}').join('&');

  //   // Append API secret
  //   final String signString = '$toSign$apiSecret';

  //   // Generate the SHA-256 hash
  //   final signature = sha256.convert(utf8.encode(signString)).toString();
  //   return signature;
  // }

  String generateSignature({Map<String, dynamic>? params, required String apiSecret}) {
    String? signature;
    try {
      Map<String, dynamic> signatureParams = {}..addAll(params ?? {});

      // Add timestamp (in seconds)
      signatureParams['timestamp'] = (DateTime.now().millisecondsSinceEpoch / 1000).round();

      // Remove unwanted parameters
      signatureParams.removeWhere((key, value) => value == null || excludeKeys.contains(key));

      // Merge key-value pairs into 'key=value'
      List<String> paramsList = [];
      signatureParams.forEach((key, value) {
        if (value != null) {
          if (value is List) {
            paramsList.add('$key=${value.join(",")}');
          } else {
            paramsList.add('$key=$value');
          }
        }
      });

      // Sort parameters alphabetically
      paramsList.sort();

      // Join sorted parameters with '&'
      String paramsString = paramsList.join('&');

      // Add API secret and hash with SHA-1
      paramsString += apiSecret;
      var bytes = utf8.encode(paramsString.trim());
      signature = sha1.convert(bytes).toString();
    } catch (e) {
      log('Error generating signature: $e');
    }

    return signature ?? '';
  }
}

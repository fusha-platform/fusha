import 'package:firebase_auth/firebase_auth.dart';

class FireAuthService {
  FireAuthService._();

  static final FireAuthService _instance = FireAuthService._(); // Single instance

  static FireAuthService get instance => _instance; // Exposing single instance

  static final FirebaseAuth fa = FirebaseAuth.instance;

  // Method to verify phone number and send OTP
  Future<void> verifyPhoneNumber({
    required String phoneNumber, // Phone number (e.g., +1234567890)
    required Function(PhoneAuthCredential) onVerificationCompleted, // Callback for auto-verification
    required Function(FirebaseAuthException) onVerificationFailed, // Callback for verification failure
    required Function(String, int?) onCodeSent, // Callback when OTP is sent
    required Function(String) onCodeAutoRetrievalTimeout, // Callback for auto-retrieval timeout
    int? autoRetrievalTimeout, // Timeout duration for auto-retrieval (optional)
  }) async {
    await fa.verifyPhoneNumber(
      phoneNumber: phoneNumber,
      verificationCompleted: onVerificationCompleted,
      verificationFailed: onVerificationFailed,
      codeSent: onCodeSent,
      codeAutoRetrievalTimeout: onCodeAutoRetrievalTimeout,
      timeout: Duration(seconds: autoRetrievalTimeout ?? 120), // Default timeout is 120 seconds -> 2 minutes
    );
  }

  // Method to sign in with OTP
  Future<UserCredential> signInWithOtp({
    required String verificationId, // Verification ID from `onCodeSent`
    required String smsCode, // OTP entered by the user
  }) async {
    // Create a PhoneAuthCredential using the verification ID and OTP
    final AuthCredential credential = PhoneAuthProvider.credential(
      verificationId: verificationId,
      smsCode: smsCode,
    );

    // Sign in with the credential
    return await fa.signInWithCredential(credential);
  }
}

class ErrorScreenArgs {
  final String? image;
  final String? message;
  final String? buttonTitle;
  final void Function()? onPressed;

  ErrorScreenArgs({
    this.image,
    this.message,
    this.buttonTitle,
    this.onPressed,
  });

  ErrorScreenArgs copyWith({
    String? image,
    String? message,
    String? buttonTitle,
    void Function()? onPressed,
  }) {
    return ErrorScreenArgs(
      image: image ?? this.image,
      message: message ?? this.message,
      buttonTitle: buttonTitle ?? this.buttonTitle,
      onPressed: onPressed ?? this.onPressed,
    );
  }
}

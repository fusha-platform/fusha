extension CountryCodeToFlag on String {
  String toFlagEmoji() {
    final code = length == 2 ? toUpperCase() : 'PS';

    const base = 0x1F1E6;

    return String.fromCharCodes([
      base + code.codeUnitAt(0) - 65,
      base + code.codeUnitAt(1) - 65,
    ]);
  }
}

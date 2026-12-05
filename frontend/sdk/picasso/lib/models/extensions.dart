import 'dart:math';

import 'package:material_ui/material_ui.dart';
import 'package:localization/exports.dart' as l10n;

extension HexaColor on Color {
  static Color fromHex(String hex) {
    hex = hex.replaceAll('#', '');
    if (hex.length == 6) {
      hex = "FF$hex";
    }
    return Color(int.parse(hex, radix: 16));
  }
}

extension AlignmentX on Alignment {
  Alignment opposite() {
    Map<Alignment, Alignment> opposites = {
      Alignment.topLeft: Alignment.bottomRight,
      Alignment.topRight: Alignment.bottomLeft,
      Alignment.bottomRight: Alignment.topLeft,
      Alignment.bottomLeft: Alignment.topRight,
      Alignment.centerLeft: Alignment.centerRight,
      Alignment.centerRight: Alignment.centerLeft,
      Alignment.bottomCenter: Alignment.topCenter,
      Alignment.topCenter: Alignment.bottomCenter,
    };

    return opposites[this] ?? Alignment.center;
  }
}

extension Dimensions on BuildContext {
  double defaultBottomPadding({double minimum = 10}) {
    return max(
      MediaQuery.of(this).viewPadding.bottom,
      minimum,
    );
  }

  double screenContentHeight() {
    return MediaQuery.of(this).size.height - kToolbarHeight - MediaQuery.of(this).viewPadding.top;
  }

  double screenHeight() {
    return MediaQuery.of(this).size.height;
  }
}

extension DateTimeX on DateTime {
  static DateTime get current => _current();

  static DateTime _current() {
    DateTime now = DateTime.now();

    return DateTime(now.year, now.month, now.day, now.hour, now.minute);
  }
}

extension NumberLocalization on String {
  String toLocalizedNum() {
    final locale = l10n.Intl.getCurrentLocale(); // get current locale
    const arabicNumbers = '٠١٢٣٤٥٦٧٨٩';
    const englishNumbers = '0123456789';
    if (locale.contains('ar')) {
      // if the locale is Arabic, convert the number to Arabic digits
      final numString = toString().replaceAllMapped(RegExp(r'\d'), (match) => arabicNumbers[int.parse(match.group(0)!)]);
      return numString;
    } else {
      String result = '';
      for (int i = 0; i < length; i++) {
        final char = this[i];
        final index = arabicNumbers.indexOf(char);
        if (index != -1) {
          result += englishNumbers[index];
        } else {
          result += char;
        }
      }

      return result;
    }
  }

  String toEnglishNum() {
    const arabicNumbers = '٠١٢٣٤٥٦٧٨٩';
    const englishNumbers = '0123456789';

    String result = '';
    for (int i = 0; i < length; i++) {
      final char = this[i];
      final index = arabicNumbers.indexOf(char);
      if (index != -1) {
        result += englishNumbers[index];
      } else {
        result += char;
      }
    }

    return result;
  }

  String toArabicNum() {
    const arabicNumbers = '٠١٢٣٤٥٦٧٨٩';
    const englishNumbers = '0123456789';

    String result = '';
    for (int i = 0; i < length; i++) {
      final char = this[i];
      final index = englishNumbers.indexOf(char);
      if (index != -1) {
        result += arabicNumbers[index];
      } else {
        result += char;
      }
    }

    return result;
  }

  String toLocalizedAmPm() {
    final locale = l10n.Intl.getCurrentLocale();
    if (locale.contains('ar')) {
      // Convert to Arabic AM/PM
      return replaceAll('AM', 'ص').replaceAll('PM', 'م').replaceAll('am', 'ص').replaceAll('pm', 'م');
    } else {
      // Convert Arabic AM/PM to English
      return replaceAll('ص', 'AM').replaceAll('م', 'PM');
    }
  }

  /// Convert Arabic AM/PM to English equivalents
  String toEnglishAmPm() {
    return replaceAll('ص', 'AM').replaceAll('م', 'PM');
  }

  TimeOfDay? parseTimeString() {
    if (isEmpty) return null;

    try {
      // Convert to English format first for parsing
      String normalizedTime = toEnglishNum().toEnglishAmPm().trim();

      // Split by colon
      final timeParts = normalizedTime.split(':');
      if (timeParts.length != 2) return null;

      int hour = int.parse(timeParts[0].trim());

      // Extract minute and AM/PM part
      final minuteAndPeriod = timeParts[1].trim().split(' ');
      if (minuteAndPeriod.isEmpty) return null;

      int minute = int.parse(minuteAndPeriod[0]);

      // Handle AM/PM if present
      if (minuteAndPeriod.length > 1) {
        final period = minuteAndPeriod[1].toUpperCase();
        if (period == 'PM' && hour != 12) {
          hour += 12;
        } else if (period == 'AM' && hour == 12) {
          hour = 0;
        }
      }

      // Validate hour and minute ranges
      if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
        return TimeOfDay.now();
      }

      return TimeOfDay(
        hour: hour,
        minute: minute,
      );
    } catch (e) {
      return TimeOfDay.now();
    }
  }
}

extension HandlePrice on String {
  String formatPrice() {
    double price = double.parse(this);

    if (price % 1 == 0) {
      return '${price.toInt()}';
    }

    return price.toStringAsFixed(2);
  }
}

extension IntegerX on double {
  BorderRadius toCircularRadius() {
    return BorderRadius.circular(this);
  }

  String presentable() {
    if (this % 1 == 0) {
      return toInt().toString();
    }

    return toStringAsFixed(2);
  }
}

extension NumX on num {
  String presentable() {
    if (this % 1 == 0) {
      return toInt().toString();
    }

    return toStringAsFixed(2);
  }

  String toThreeDecimalString() {
    if (this % 1 == 0) {
      return toDouble().toString();
    }
    return toStringAsFixed(3);
  }

  double toThreeDecimal() {
    return double.parse(toStringAsFixed(3));
  }

  int toNear2Digit() {
    return double.parse(toStringAsFixed(2)).toInt();
  }

  String toTwoDigitAfterDecimal() {
    return toStringAsFixed(2);
  }
}

extension ChangeChars on String {
  String capitalizeFirstLetter() {
    if (isEmpty) {
      return this;
    }
    return this[0].toUpperCase() + substring(1);
  }
}

extension LanguageDetection on String {
  bool containsArabic() {
    final arabicRegex = RegExp(r'[\u0600-\u06FF]');
    return arabicRegex.hasMatch(this);
  }

  bool containsEnglish() {
    final englishRegex = RegExp(r'[a-zA-Z]');
    return englishRegex.hasMatch(this);
  }
}

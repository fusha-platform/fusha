import 'package:material_ui/material_ui.dart';
import 'package:picasso/models/config.dart';
import 'package:picasso/models/theme.dart';

import '../../di/injection_container.dart';

PicassoTheme get _t => sl<Config>().theme!;

// t0 = 32px ──────────────────────────────────────────────────────────────────
TextStyle get t0w900 => const TextStyle(fontSize: 32, fontWeight: FontWeight.w900, fontFamily: 'Poppins');

// t1 = 28px ──────────────────────────────────────────────────────────────────
TextStyle get t1w600 => const TextStyle(fontSize: 28, fontWeight: FontWeight.w600, fontFamily: 'Poppins');
TextStyle get t1w500 => const TextStyle(fontSize: 28, fontWeight: FontWeight.w500, fontFamily: 'Poppins');
TextStyle get t1w400 => const TextStyle(fontSize: 28, fontWeight: FontWeight.w400, fontFamily: 'Poppins');
TextStyle get t1w300 => const TextStyle(fontSize: 28, fontWeight: FontWeight.w300, fontFamily: 'Poppins');

// t2 = 26px ──────────────────────────────────────────────────────────────────
TextStyle get t2w900 => const TextStyle(fontSize: 26, fontWeight: FontWeight.w900, fontFamily: 'Poppins');
TextStyle get t2w700 => const TextStyle(fontSize: 26, fontWeight: FontWeight.w700, fontFamily: 'Poppins');
TextStyle get t2w600 => const TextStyle(fontSize: 26, fontWeight: FontWeight.w600, fontFamily: 'Poppins');
TextStyle get t2w500 => const TextStyle(fontSize: 26, fontWeight: FontWeight.w500, fontFamily: 'Poppins');
TextStyle get t2w400 => const TextStyle(fontSize: 26, fontWeight: FontWeight.w400, fontFamily: 'Poppins');
TextStyle get t2w300 => const TextStyle(fontSize: 26, fontWeight: FontWeight.w300, fontFamily: 'Poppins');

// t3 = 24px ──────────────────────────────────────────────────────────────────
TextStyle get t3w900 => const TextStyle(fontSize: 24, fontWeight: FontWeight.w900, fontFamily: 'Poppins');
TextStyle get t3w700 => const TextStyle(fontSize: 24, fontWeight: FontWeight.w700, fontFamily: 'Poppins');
TextStyle get t3w600 => const TextStyle(fontSize: 24, fontWeight: FontWeight.w600, fontFamily: 'Poppins');
TextStyle get t3w500 => const TextStyle(fontSize: 24, fontWeight: FontWeight.w500, fontFamily: 'Poppins');
TextStyle get t3w400 => const TextStyle(fontSize: 24, fontWeight: FontWeight.w400, fontFamily: 'Poppins');
TextStyle get t3w300 => const TextStyle(fontSize: 24, fontWeight: FontWeight.w300, fontFamily: 'Poppins');

// t4 = 22px ──────────────────────────────────────────────────────────────────
TextStyle get t4w700 => const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, fontFamily: 'Poppins');
TextStyle get t4w600 => const TextStyle(fontSize: 22, fontWeight: FontWeight.w600, fontFamily: 'Poppins');
TextStyle get t4w500 => const TextStyle(fontSize: 22, fontWeight: FontWeight.w500, fontFamily: 'Poppins');
TextStyle get t4w400 => const TextStyle(fontSize: 22, fontWeight: FontWeight.w400, fontFamily: 'Poppins');
TextStyle get t4w300 => const TextStyle(fontSize: 22, fontWeight: FontWeight.w300, fontFamily: 'Poppins');

// t5 = 20px ──────────────────────────────────────────────────────────────────
TextStyle get t5w900 => const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, fontFamily: 'Poppins');
TextStyle get t5w700 => const TextStyle(fontSize: 20, fontWeight: FontWeight.w700, fontFamily: 'Poppins');
TextStyle get t5w600 => const TextStyle(fontSize: 20, fontWeight: FontWeight.w600, fontFamily: 'Poppins');
TextStyle get t5w500 => const TextStyle(fontSize: 20, fontWeight: FontWeight.w500, fontFamily: 'Poppins');
TextStyle get t5w400 => const TextStyle(fontSize: 20, fontWeight: FontWeight.w400, fontFamily: 'Poppins');
TextStyle get t5w300 => const TextStyle(fontSize: 20, fontWeight: FontWeight.w300, fontFamily: 'Poppins');

// t6 = 18px ──────────────────────────────────────────────────────────────────
TextStyle get t6w900 => const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, fontFamily: 'Poppins');
TextStyle get t6w700 => const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, fontFamily: 'Poppins');
TextStyle get t6w600 => const TextStyle(fontSize: 18, fontWeight: FontWeight.w600, fontFamily: 'Poppins');
TextStyle get t6w500 => const TextStyle(fontSize: 18, fontWeight: FontWeight.w500, fontFamily: 'Poppins');
TextStyle get t6w400 => const TextStyle(fontSize: 18, fontWeight: FontWeight.w400, fontFamily: 'Poppins');
TextStyle get t6w300 => const TextStyle(fontSize: 18, fontWeight: FontWeight.w300, fontFamily: 'Poppins');
TextStyle get t6w500ButtonTextStyle => t6w500.copyWith(color: _t.buttonContentColor);

// t7 = 16px ──────────────────────────────────────────────────────────────────
TextStyle get t7w900 => const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, fontFamily: 'Poppins');
TextStyle get t7w700 => const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, fontFamily: 'Poppins');
TextStyle get t7w600 => const TextStyle(fontSize: 16, fontWeight: FontWeight.w600, fontFamily: 'Poppins');
TextStyle get t7w500 => const TextStyle(fontSize: 16, fontWeight: FontWeight.w500, fontFamily: 'Poppins');
TextStyle get t7w400 => const TextStyle(fontSize: 16, fontWeight: FontWeight.w400, fontFamily: 'Poppins');
TextStyle get t7w300 => const TextStyle(fontSize: 16, fontWeight: FontWeight.w300, fontFamily: 'Poppins');
TextStyle get t7w500ButtonTextStyle => t7w500.copyWith(color: _t.buttonContentColor);

// t8 = 14px ──────────────────────────────────────────────────────────────────
TextStyle get t8w900 => const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, fontFamily: 'Poppins');
TextStyle get t8w700 => const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, fontFamily: 'Poppins');
TextStyle get t8w600 => const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, fontFamily: 'Poppins');
TextStyle get t8w500 => const TextStyle(fontSize: 14, fontWeight: FontWeight.w500, fontFamily: 'Poppins');
TextStyle get t8w400 => const TextStyle(fontSize: 14, fontWeight: FontWeight.w400, fontFamily: 'Poppins');
TextStyle get t8w300 => const TextStyle(fontSize: 14, fontWeight: FontWeight.w300, fontFamily: 'Poppins');
TextStyle get t8w500ButtonTextStyle => t8w500.copyWith(color: _t.buttonContentColor);

// t9 = 12px ──────────────────────────────────────────────────────────────────
TextStyle get t9w900 => const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, fontFamily: 'Poppins');
TextStyle get t9w700 => const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, fontFamily: 'Poppins');
TextStyle get t9w600 => const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, fontFamily: 'Poppins');
TextStyle get t9w500 => const TextStyle(fontSize: 12, fontWeight: FontWeight.w500, fontFamily: 'Poppins');
TextStyle get t9w400 => const TextStyle(fontSize: 12, fontWeight: FontWeight.w400, fontFamily: 'Poppins');
TextStyle get t9w300 => const TextStyle(fontSize: 12, fontWeight: FontWeight.w300, fontFamily: 'Poppins');
TextStyle get t9w500ButtonTextStyle => t9w500.copyWith(color: _t.buttonContentColor);

// t10 = 10px ─────────────────────────────────────────────────────────────────
TextStyle get t10w600 => const TextStyle(fontSize: 10, fontWeight: FontWeight.w600, fontFamily: 'Poppins');
TextStyle get t10w500 => const TextStyle(fontSize: 10, fontWeight: FontWeight.w500, fontFamily: 'Poppins');
TextStyle get t10w400 => const TextStyle(fontSize: 10, fontWeight: FontWeight.w400, fontFamily: 'Poppins');
TextStyle get t10w300 => const TextStyle(fontSize: 10, fontWeight: FontWeight.w300, fontFamily: 'Poppins');

// t17 = 17px (special size) ──────────────────────────────────────────────────
TextStyle get t17w900 => const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, fontFamily: 'Poppins');
TextStyle get t17w700 => const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, fontFamily: 'Poppins');

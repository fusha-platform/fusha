import 'package:material_ui/material_ui.dart';
import 'package:picasso/models/extensions.dart';

class PicassoTheme {
  bool _isDarkTheme;
  final String _customerColor;
  final String _customerColorLight;
  final String _accentColor;
  final String _superBlack;
  final String _superWhite;
  final String _aquamarine;
  final String _lightBlueSky;
  final String _lightSteelBlue;
  final String _scaffoldBg;
  final String _midNightBlue;
  final String _black;
  final String _white0;
  final String _white1;
  final String _grey0;
  final String _grey1;
  final String _grey2;
  final String _grey3;
  final String _grey4;
  final String _grey5;
  final String _grey6;
  final String _grey7;
  final String _grey8;
  final String _grey9;
  final String _grey10;
  final String _grey11;
  final String _grey12;
  final String _grey13;
  final String _grey14;
  final String _grey15;
  final String _grey16;
  final String _grey17;
  final String _grey18;
  final String _grey19;
  final String _red1;
  final String _red2;
  final String _red3;
  final String _red4;
  final String _red5;
  final String _red6;
  final String _orange1;
  final String _orange2;
  final String _orange3;
  final String _yellow1;
  final String _yellow2;
  final String _yellow3;
  final String _yellow4;
  final String _green1;
  final String _green2;
  final String _green3;
  final String _green4;
  final String _green5;
  final String _green6;
  final String _green7;
  final String _purple1;
  final String _purple2;
  final String _brown1;
  final String _brown2;
  final String _brown3;
  final String _blue1;
  final String _blue2;
  final String _blue3;
  final String _blue4;
  final String _blue5;
  final String _blue6;
  final String _blue7;
  final String _pink1;
  final String _pink2;

  // App-level color tokens — light/dark variants used by the app's theme builder.
  // These live here so the entire palette has a single source of truth in config.
  final String _backgroundLight; // warm off-white page background (light mode)
  final String _backgroundDark; // near-black page background (dark mode)
  final String _blackBackground; // scaffold background in dark mode
  final String _surfaceDark; // card/surface background in dark mode
  final String _sheetDark; // bottom sheet background in dark mode
  final String _cardDark; // base card color in dark mode
  final String _cardDarker; // darker card variant for layered contrast
  final String _cardLoadingDark; // shimmer/loading card placeholder in dark mode
  final String _cloudWhite; // soft off-white used on dark surfaces
  final String _fontLighterLight; // secondary/lighter text in light mode
  final String _fontLighterDark; // secondary/lighter text in dark mode
  final String _primaryTextLight; // prominent hero text in light mode
  final String _secondaryTextDark; // subdued secondary text in dark mode
  final String _hintLight; // input hint text in light mode
  final String _hintDark; // input hint text in dark mode
  final String _inputFillLight; // input field fill color in light mode
  final String _inputFillDark; // input field fill color in dark mode
  final String _shimmerDark; // shimmer loading animation color in dark mode
  final String _secondaryGreen; // deep green secondary brand accent
  final String _sectionBand; // alternating section background (#F0F4F4)

  PicassoTheme({
    required bool isDarkTheme,
    required String customerColor,
    required String customerColorLight,
    required String accentColor,
    required String superBlack,
    required String superWhite,
    required String aquamarine,
    required String lightBlueSky,
    required String lightSteelBlue,
    required String scaffoldBg,
    required String midNightBlue,
    required String black,
    required String white0,
    required String white1,
    required String grey0,
    required String grey1,
    required String grey2,
    required String grey3,
    required String grey4,
    required String grey5,
    required String grey6,
    required String grey7,
    required String grey8,
    required String grey9,
    required String grey10,
    required String grey11,
    required String grey12,
    required String grey13,
    required String grey14,
    required String grey15,
    required String grey16,
    required String grey17,
    required String grey18,
    required String grey19,
    required String red1,
    required String red2,
    required String red3,
    required String red4,
    required String red5,
    required String red6,
    required String orange1,
    required String orange2,
    required String orange3,
    required String yellow1,
    required String yellow2,
    required String yellow3,
    required String yellow4,
    required String green1,
    required String green2,
    required String green3,
    required String green4,
    required String green5,
    required String green6,
    required String green7,
    required String purple1,
    required String purple2,
    required String brown1,
    required String brown2,
    required String brown3,
    required String blue1,
    required String blue2,
    required String blue3,
    required String blue4,
    required String blue5,
    required String blue6,
    required String blue7,
    required String pink1,
    required String pink2,
    required String backgroundLight,
    required String backgroundDark,
    required String blackBackground,
    required String surfaceDark,
    required String sheetDark,
    required String cardDark,
    required String cardDarker,
    required String cardLoadingDark,
    required String cloudWhite,
    required String fontLighterLight,
    required String fontLighterDark,
    required String primaryTextLight,
    required String secondaryTextDark,
    required String hintLight,
    required String hintDark,
    required String inputFillLight,
    required String inputFillDark,
    required String shimmerDark,
    required String secondaryGreen,
    required String sectionBand,
  })  : _isDarkTheme = isDarkTheme,
        _customerColor = customerColor,
        _customerColorLight = customerColorLight,
        _accentColor = accentColor,
        _superBlack = superBlack,
        _superWhite = superWhite,
        _aquamarine = aquamarine,
        _lightBlueSky = lightBlueSky,
        _lightSteelBlue = lightSteelBlue,
        _scaffoldBg = scaffoldBg,
        _midNightBlue = midNightBlue,
        _black = black,
        _white0 = white0,
        _white1 = white1,
        _grey0 = grey0,
        _grey1 = grey1,
        _grey2 = grey2,
        _grey3 = grey3,
        _grey4 = grey4,
        _grey5 = grey5,
        _grey6 = grey6,
        _grey7 = grey7,
        _grey8 = grey8,
        _grey9 = grey9,
        _grey10 = grey10,
        _grey11 = grey11,
        _grey12 = grey12,
        _grey13 = grey13,
        _grey14 = grey14,
        _grey15 = grey15,
        _grey16 = grey16,
        _grey17 = grey17,
        _grey18 = grey18,
        _grey19 = grey19,
        _red1 = red1,
        _red2 = red2,
        _red3 = red3,
        _red4 = red4,
        _red5 = red5,
        _red6 = red6,
        _orange1 = orange1,
        _orange2 = orange2,
        _orange3 = orange3,
        _yellow1 = yellow1,
        _yellow2 = yellow2,
        _yellow3 = yellow3,
        _yellow4 = yellow4,
        _green1 = green1,
        _green2 = green2,
        _green3 = green3,
        _green4 = green4,
        _green5 = green5,
        _green6 = green6,
        _green7 = green7,
        _purple1 = purple1,
        _purple2 = purple2,
        _brown1 = brown1,
        _brown2 = brown2,
        _brown3 = brown3,
        _blue1 = blue1,
        _blue2 = blue2,
        _blue3 = blue3,
        _blue4 = blue4,
        _blue5 = blue5,
        _blue6 = blue6,
        _blue7 = blue7,
        _pink1 = pink1,
        _pink2 = pink2,
        _backgroundLight = backgroundLight,
        _backgroundDark = backgroundDark,
        _blackBackground = blackBackground,
        _surfaceDark = surfaceDark,
        _sheetDark = sheetDark,
        _cardDark = cardDark,
        _cardDarker = cardDarker,
        _cardLoadingDark = cardLoadingDark,
        _cloudWhite = cloudWhite,
        _fontLighterLight = fontLighterLight,
        _fontLighterDark = fontLighterDark,
        _primaryTextLight = primaryTextLight,
        _secondaryTextDark = secondaryTextDark,
        _hintLight = hintLight,
        _hintDark = hintDark,
        _inputFillLight = inputFillLight,
        _inputFillDark = inputFillDark,
        _shimmerDark = shimmerDark,
        _secondaryGreen = secondaryGreen,
        _sectionBand = sectionBand;

  set updateIsDarkTheme(bool value) => _isDarkTheme = value;

  bool get isDarkTheme => _isDarkTheme;

  Color get customerColor => HexaColor.fromHex(_customerColor);

  Color get customerColorLight => HexaColor.fromHex(_customerColorLight);

  Color get accentColor => HexaColor.fromHex(_accentColor);

  Color get superBlack => HexaColor.fromHex(_superBlack);

  Color get superWhite => HexaColor.fromHex(_superWhite);

  Color get aquamarine => HexaColor.fromHex(_aquamarine);

  Color get lightBlueSky => HexaColor.fromHex(_lightBlueSky);

  Color get lightSteelBlue => HexaColor.fromHex(_lightSteelBlue);

  Color get scaffoldBg => HexaColor.fromHex(_scaffoldBg);

  Color get midNightBlue => HexaColor.fromHex(_midNightBlue);

  Color get black => HexaColor.fromHex(_black);

  Color get white0 => HexaColor.fromHex(_white0);

  Color get white1 => HexaColor.fromHex(_white1);

  Color get grey0 => HexaColor.fromHex(_grey0);

  Color get grey1 => HexaColor.fromHex(_grey1);

  Color get grey2 => HexaColor.fromHex(_grey2);

  Color get grey3 => HexaColor.fromHex(_grey3);

  Color get grey4 => HexaColor.fromHex(_grey4);

  Color get grey5 => HexaColor.fromHex(_grey5);

  Color get grey6 => HexaColor.fromHex(_grey6);

  Color get grey7 => HexaColor.fromHex(_grey7);

  Color get grey8 => HexaColor.fromHex(_grey8);

  Color get grey9 => HexaColor.fromHex(_grey9);

  Color get grey10 => HexaColor.fromHex(_grey10);

  Color get grey11 => HexaColor.fromHex(_grey11);

  Color get grey12 => HexaColor.fromHex(_grey12);

  Color get grey13 => HexaColor.fromHex(_grey13);

  Color get grey14 => HexaColor.fromHex(_grey14);

  Color get grey15 => HexaColor.fromHex(_grey15);

  Color get grey16 => HexaColor.fromHex(_grey16);

  Color get grey17 => HexaColor.fromHex(_grey17);

  Color get grey18 => HexaColor.fromHex(_grey18);

  Color get grey19 => HexaColor.fromHex(_grey19);

  Color get red1 => HexaColor.fromHex(_red1);

  Color get red2 => HexaColor.fromHex(_red2);

  Color get red3 => HexaColor.fromHex(_red3);

  Color get red4 => HexaColor.fromHex(_red4);

  Color get red5 => HexaColor.fromHex(_red5);

  Color get red6 => HexaColor.fromHex(_red6);

  Color get orange1 => HexaColor.fromHex(_orange1);

  Color get orange2 => HexaColor.fromHex(_orange2);

  Color get orange3 => HexaColor.fromHex(_orange3);

  Color get yellow1 => HexaColor.fromHex(_yellow1);

  Color get yellow2 => HexaColor.fromHex(_yellow2);

  Color get yellow3 => HexaColor.fromHex(_yellow3);

  Color get yellow4 => HexaColor.fromHex(_yellow4);

  Color get green1 => HexaColor.fromHex(_green1);

  Color get green2 => HexaColor.fromHex(_green2);

  Color get green3 => HexaColor.fromHex(_green3);

  Color get green4 => HexaColor.fromHex(_green4);

  Color get green5 => HexaColor.fromHex(_green5);

  Color get green6 => HexaColor.fromHex(_green6);

  Color get green7 => HexaColor.fromHex(_green7);

  Color get purple1 => HexaColor.fromHex(_purple1);

  Color get purple2 => HexaColor.fromHex(_purple2);

  Color get brown1 => HexaColor.fromHex(_brown1);

  Color get brown2 => HexaColor.fromHex(_brown2);

  Color get brown3 => HexaColor.fromHex(_brown3);

  Color get blue1 => HexaColor.fromHex(_blue1);

  Color get blue2 => HexaColor.fromHex(_blue2);

  Color get blue3 => HexaColor.fromHex(_blue3);

  Color get blue4 => HexaColor.fromHex(_blue4);

  Color get blue5 => HexaColor.fromHex(_blue5);

  Color get blue6 => HexaColor.fromHex(_blue6);

  Color get blue7 => HexaColor.fromHex(_blue7);

  Color get pink1 => HexaColor.fromHex(_pink1);

  Color get pink2 => HexaColor.fromHex(_pink2);

  Color get backgroundLight => HexaColor.fromHex(_backgroundLight);

  Color get backgroundDark => HexaColor.fromHex(_backgroundDark);

  Color get blackBackground => HexaColor.fromHex(_blackBackground);

  Color get surfaceDark => HexaColor.fromHex(_surfaceDark);

  Color get sheetDark => HexaColor.fromHex(_sheetDark);

  Color get cardDark => HexaColor.fromHex(_cardDark);

  Color get cardDarker => HexaColor.fromHex(_cardDarker);

  Color get cardLoadingDark => HexaColor.fromHex(_cardLoadingDark);

  Color get cloudWhite => HexaColor.fromHex(_cloudWhite);

  Color get fontLighterLight => HexaColor.fromHex(_fontLighterLight);

  Color get fontLighterDark => HexaColor.fromHex(_fontLighterDark);

  Color get primaryTextLight => HexaColor.fromHex(_primaryTextLight);

  Color get secondaryTextDark => HexaColor.fromHex(_secondaryTextDark);

  Color get hintLight => HexaColor.fromHex(_hintLight);

  Color get hintDark => HexaColor.fromHex(_hintDark);

  Color get inputFillLight => HexaColor.fromHex(_inputFillLight);

  Color get inputFillDark => HexaColor.fromHex(_inputFillDark);

  Color get shimmerDark => HexaColor.fromHex(_shimmerDark);

  Color get secondaryGreen => HexaColor.fromHex(_secondaryGreen);

  Color get sectionBand => HexaColor.fromHex(_sectionBand);

  Color get defaultTextColor => _isDarkTheme ? superWhite : superBlack;

  Color get fontLighter => _isDarkTheme ? fontLighterDark : fontLighterLight;

  factory PicassoTheme.fromJson(Map<String, dynamic> json) => PicassoTheme(
        isDarkTheme: json['is_dark_theme'],
        customerColor: json['customer_color'],
        customerColorLight: json['customer_color_light'],
        accentColor: json['accent_color'],
        superBlack: json['super_black'],
        superWhite: json['super_white'],
        aquamarine: json['aquamarine'],
        lightBlueSky: json['light_blue_sky'],
        lightSteelBlue: json['light_steel_blue'],
        scaffoldBg: json['scaffold_bg'],
        midNightBlue: json['mid_night_blue'],
        black: json['black'],
        white0: json['white0'],
        white1: json['white1'],
        grey0: json['grey_0'],
        grey1: json['grey_1'],
        grey2: json['grey_2'],
        grey3: json['grey_3'],
        grey4: json['grey_4'],
        grey5: json['grey_5'],
        grey6: json['grey_6'],
        grey7: json['grey_7'],
        grey8: json['grey_8'],
        grey9: json['grey_9'],
        grey10: json['grey_10'],
        grey11: json['grey_11'],
        grey12: json['grey_12'],
        grey13: json['grey_13'],
        grey14: json['grey_14'],
        grey15: json['grey_15'],
        grey16: json['grey_16'],
        grey17: json['grey_17'],
        grey18: json['grey_18'],
        grey19: json['grey_19'],
        red1: json['red_1'],
        red2: json['red_2'],
        red3: json['red_3'],
        red4: json['red_4'],
        red5: json['red_5'],
        red6: json['red_6'],
        orange1: json['orange_1'],
        orange2: json['orange_2'],
        orange3: json['orange_3'],
        yellow1: json['yellow_1'],
        yellow2: json['yellow_2'],
        yellow3: json['yellow_3'],
        yellow4: json['yellow_4'],
        green1: json['green_1'],
        green2: json['green_2'],
        green3: json['green_3'],
        green4: json['green_4'],
        green5: json['green_5'],
        green6: json['green_6'],
        green7: json['green_7'],
        purple1: json['purple_1'],
        purple2: json['purple_2'],
        brown1: json['brown_1'],
        brown2: json['brown_2'],
        brown3: json['brown_3'],
        blue1: json['blue_1'],
        blue2: json['blue_2'],
        blue3: json['blue_3'],
        blue4: json['blue_4'],
        blue5: json['blue_5'],
        blue6: json['blue_6'],
        blue7: json['blue_7'],
        pink1: json['pink_1'],
        pink2: json['pink_2'],
        backgroundLight: json['background_light'],
        backgroundDark: json['background_dark'],
        blackBackground: json['black_background'],
        surfaceDark: json['surface_dark'],
        sheetDark: json['sheet_dark'],
        cardDark: json['card_dark'],
        cardDarker: json['card_darker'],
        cardLoadingDark: json['card_loading_dark'],
        cloudWhite: json['cloud_white'],
        fontLighterLight: json['font_lighter_light'],
        fontLighterDark: json['font_lighter_dark'],
        primaryTextLight: json['primary_text_light'],
        secondaryTextDark: json['secondary_text_dark'],
        hintLight: json['hint_light'],
        hintDark: json['hint_dark'],
        inputFillLight: json['input_fill_light'],
        inputFillDark: json['input_fill_dark'],
        shimmerDark: json['shimmer_dark'],
        secondaryGreen: json['secondary_green'],
        sectionBand: json['section_band'],
      );

  Map<String, dynamic> toJson() {
    final Map<String, dynamic> data = <String, dynamic>{};
    data['is_dark_theme'] = _isDarkTheme;
    data['customer_color'] = _customerColor;
    data['customer_color_light'] = _customerColorLight;
    data['accent_color'] = _accentColor;
    data['super_black'] = _superBlack;
    data['super_white'] = _superWhite;
    data['aquamarine'] = _aquamarine;
    data['light_blue_sky'] = _lightBlueSky;
    data['light_steel_blue'] = _lightSteelBlue;
    data['scaffold_bg'] = _scaffoldBg;
    data['mid_night_blue'] = _midNightBlue;
    data['black'] = _black;
    data['white0'] = _white0;
    data['white1'] = _white1;
    data['grey_0'] = _grey0;
    data['grey_1'] = _grey1;
    data['grey_2'] = _grey2;
    data['grey_3'] = _grey3;
    data['grey_4'] = _grey4;
    data['grey_5'] = _grey5;
    data['grey_6'] = _grey6;
    data['grey_7'] = _grey7;
    data['grey_8'] = _grey8;
    data['grey_9'] = _grey9;
    data['grey_10'] = _grey10;
    data['grey_11'] = _grey11;
    data['grey_12'] = _grey12;
    data['grey_13'] = _grey13;
    data['grey_14'] = _grey14;
    data['grey_15'] = _grey15;
    data['grey_16'] = _grey16;
    data['grey_17'] = _grey17;
    data['grey_18'] = _grey18;
    data['grey_19'] = _grey19;
    data['red_1'] = _red1;
    data['red_2'] = _red2;
    data['red_3'] = _red3;
    data['red_4'] = _red4;
    data['red_5'] = _red5;
    data['red_6'] = _red6;
    data['orange_1'] = _orange1;
    data['orange_2'] = _orange2;
    data['orange_3'] = _orange3;
    data['yellow_1'] = _yellow1;
    data['yellow_2'] = _yellow2;
    data['yellow_3'] = _yellow3;
    data['yellow_4'] = _yellow4;
    data['green_1'] = _green1;
    data['green_2'] = _green2;
    data['green_3'] = _green3;
    data['green_4'] = _green4;
    data['green_5'] = _green5;
    data['green_6'] = _green6;
    data['green_7'] = _green7;
    data['purple_1'] = _purple1;
    data['purple_2'] = _purple2;
    data['brown_1'] = _brown1;
    data['brown_2'] = _brown2;
    data['brown_3'] = _brown3;
    data['blue_1'] = _blue1;
    data['blue_2'] = _blue2;
    data['blue_3'] = _blue3;
    data['blue_4'] = _blue4;
    data['blue_5'] = _blue5;
    data['blue_6'] = _blue6;
    data['blue_7'] = _blue7;
    data['pink_1'] = _pink1;
    data['pink_2'] = _pink2;
    data['background_light'] = _backgroundLight;
    data['background_dark'] = _backgroundDark;
    data['black_background'] = _blackBackground;
    data['surface_dark'] = _surfaceDark;
    data['sheet_dark'] = _sheetDark;
    data['card_dark'] = _cardDark;
    data['card_darker'] = _cardDarker;
    data['card_loading_dark'] = _cardLoadingDark;
    data['cloud_white'] = _cloudWhite;
    data['font_lighter_light'] = _fontLighterLight;
    data['font_lighter_dark'] = _fontLighterDark;
    data['primary_text_light'] = _primaryTextLight;
    data['secondary_text_dark'] = _secondaryTextDark;
    data['hint_light'] = _hintLight;
    data['hint_dark'] = _hintDark;
    data['input_fill_light'] = _inputFillLight;
    data['input_fill_dark'] = _inputFillDark;
    data['shimmer_dark'] = _shimmerDark;
    data['secondary_green'] = _secondaryGreen;
    data['section_band'] = _sectionBand;
    return data;
  }

  Color get buttonContentColor => _isDarkTheme ? superWhite : grey0;

  Color get buttonContentSecondaryColor => _isDarkTheme ? white0 : grey0;

  Color get negativeActionButtonColor => _isDarkTheme ? customerColor : grey0;

  Color disabledStateColor({required bool isDisabled}) => isDisabled
      ? superWhite
      : _isDarkTheme
          ? customerColor
          : grey0;

  Color disabledStateButtonContentColor({required bool isDisabled}) => isDisabled
      ? superWhite
      : _isDarkTheme
          ? superWhite
          : grey0;
}

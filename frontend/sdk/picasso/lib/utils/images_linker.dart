class ImagesLinker {
  ImagesLinker._internal();

  static final ImagesLinker _images = ImagesLinker._internal();

  static ImagesLinker get instance => _images;

  factory ImagesLinker() {
    return _images;
  }

  String? _basePath;

  String get logo => _assetGetter('app_logo.png');
  String get errorPhotos => _assetGetter('error_image.png');
  String get errorScreen => _assetGetter('error_screen_image.png');
  String get flagKSA => _assetGetter('country_flag_image.svg');
  String get pinSVG => _assetGetter('pin_icon.svg');
  String get googleMapsIcon => _assetGetter('google_maps_icon.png');
  String get search => _assetGetter('search.svg');
  String get bg => _assetGetter('Bg.svg');
  String get hand => _assetGetter('hand.svg');
  String get megaphone => _assetGetter('Megaphone.svg');
  String get jaywalk => _assetGetter('jaywalk_wild.png');
  String get wafaWalking => _assetGetter('wafa_walking.png');
  String get findaprotestDark => _assetGetter('find_protest_dark_mode.svg');
  String get findaprotestLight => _assetGetter('find_protest.svg');
  String get techForPalestine => _assetGetter('tech_for_palestine.svg');
  String get markTransparent => _assetGetter('mark-transparent.png');
  String get hexagon => _assetGetter('plus-hexagon.svg');
  String get filterByCountry => _assetGetter('sort_by_country.png');
  String get filterByTimeZone => _assetGetter('time-zones.png');
  String get globeWebsite => _assetGetter('globalization.png');
  String get cmbLight => _assetGetter('CMB_light.png');
  String get cmbDark => _assetGetter('CMB_dark.png');
  String get iphoneWelcomePage => _assetGetter('iphone_welcome_page.png');
  String get mapWelcomePage => _assetGetter('map_welcome_page.png');
  String get nationalWide => _assetGetter('national_wide.png');
  String get assemblyGetStart => _assetGetter('assembly_get_start.png');
  String get addAssembly => _assetGetter('add_assymble.png');
  String get approve => _assetGetter('approve.png');
  String get earth => _assetGetter('earth.png');
  String get issueBadge => _assetGetter('issue_badge.png');
  String get slice01 => _assetGetter('slice_01.svg');
  String get slice02 => _assetGetter('slice_02.svg');
  String get slice03 => _assetGetter('slice_03.svg');
  String get wafa => _assetGetter('wafa.png');
  String get welcomePage4 => _assetGetter('welcome_page4.svg');
  String get genericResource => _assetGetter('resource_generic.png');
  String get updateApp => _assetGetter('update_app.png');
  String get orgShareTempletCard => _assetGetter('org_share_templet_card.png');
  String get qrFrame => _assetGetter('qr_frame.png');

  void init(String path) {
    _basePath = path;
  }

  String _assetGetter(String asset) {
    return '$_basePath$asset';
  }
}

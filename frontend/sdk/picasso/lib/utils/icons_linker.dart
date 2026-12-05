class IconsLinker {
  IconsLinker._internal();

  static final IconsLinker _icons = IconsLinker._internal();

  static IconsLinker get instance => _icons;

  factory IconsLinker() {
    return _icons;
  }

  String? _basePath;

  String get search => _assetGetter('Search.svg');
  String get aboutJaywalk => _assetGetter('about_jaywalk.svg');
  String get arrowsRepeat => _assetGetter('arrows-repeat.svg');
  String get barsFilter => _assetGetter('bars-filter.svg');
  String get bookmark => _assetGetter('bookmark.svg');
  String get browseOrganizations => _assetGetter('browse_organizations.svg');
  String get calunder => _assetGetter('calunder.svg');
  String get cancel => _assetGetter('cancel.svg');
  String get changeSettings => _assetGetter('change_settings.svg');
  String get community => _assetGetter('community.svg');
  String get contactUs => _assetGetter('contact_us.svg');
  String get currentAssemblies => _assetGetter('current_assemblies.svg');
  String get curvyResource => _assetGetter('curvy_resrouce.png');
  String get deleteAccount => _assetGetter('delete_account.svg');
  String get editOrganization => _assetGetter('edit_organization.svg');
  String get editProfile => _assetGetter('edit_profile.svg');
  String get facebook => _assetGetter('facebook.svg');
  String get featuredIcon => _assetGetter('featured_icon.png');
  String get feedback => _assetGetter('feedback.svg');
  String get filter => _assetGetter('filter.svg');
  String get halfHeart => _assetGetter('half_hart.png');
  String get handFist => _assetGetter('hand-fist.svg');
  String get handResource => _assetGetter('hand_resource.svg');
  String get heartEmpty => _assetGetter('heart_empty.svg');
  String get heartFull => _assetGetter('heart_full.svg');
  String get instagram => _assetGetter('instagram.svg');
  String get joinNav => _assetGetter('join_nav.svg');
  String get organizerNav => _assetGetter('organizer_nav.svg');
  String get resourceNav => _assetGetter('resources_nav.svg');
  String get newsNav => _assetGetter('news_nav.svg');
  String get savedNav => _assetGetter('saved_nav.svg');
  String get listToggleHomePage => _assetGetter('list_toggle.svg');
  String get mapToggleHomePage => _assetGetter('map_toggle.svg');
  String get sos => _assetGetter('SOS.svg');
  String get language => _assetGetter('language.svg');
  String get learn => _assetGetter('learn.svg');
  String get lifeRing => _assetGetter('life-ring.svg');
  String get live => _assetGetter('live.svg');
  String get locationArrow => _assetGetter('location-arrow.svg');
  String get locationArrowFill => _assetGetter('location-arrow_flll.svg');
  String get location => _assetGetter('location.svg');
  String get marker => _assetGetter('marker.svg');
  String get more => _assetGetter('more.svg');
  String get myResources => _assetGetter('my_resources.svg');
  String get notification => _assetGetter('notification.svg');
  String get onlineIcon => _assetGetter('onlineـicon.png');
  String get pinOnMap => _assetGetter('pin_on_map.svg');
  String get plusHexagon => _assetGetter('plus-hexagon.svg');
  String get podcast => _assetGetter('podcast.svg');
  String get sealQuestion => _assetGetter('seal-question.svg');
  String get shareArrow => _assetGetter('share_arrow.svg');
  String get sharePlane => _assetGetter('share_plane.svg');
  String get tablerEdit => _assetGetter('tabler_edit.svg');
  String get termsConditions => _assetGetter('terms_conditions.svg');
  String get tikTok => _assetGetter('tik-tok.svg');
  String get time => _assetGetter('time.svg');
  String get twitter => _assetGetter('twitter.svg');
  String get upscrolled => _assetGetter('upscrolled.svg');
  String get resourceIconLight => _assetGetter('resource_icon_light.svg');
  String get resourceIconDark => _assetGetter('resource_icon_dark.svg');

  void init(String path) {
    _basePath = path;
  }

  String _assetGetter(String asset) {
    return '$_basePath$asset';
  }
}

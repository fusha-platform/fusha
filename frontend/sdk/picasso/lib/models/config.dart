import '../utils/icons_linker.dart';
import '../utils/images_linker.dart';
import 'theme.dart';

enum Environment {
  prod('prod'),
  stg('stg'),
  dev('dev');

  const Environment(this.value);
  final String value;
}

extension StringX on String {
  Environment toEnvironment() {
    switch (this) {
      case 'dev':
        return Environment.dev;
      case 'stg':
        return Environment.stg;
      case 'prod':
        return Environment.prod;
      default:
        return Environment.dev;
    }
  }
}

class Config {
  Environment? environment;
  String? baseUrl;
  String? locationBaseUrl;
  String? termsConditionsUrl;
  String? privacyPolicyUrl;
  String? deleteAccountUrl;
  String? mixpanelToken;
  String? domain;
  String? domainId;
  String? appVariant;
  List<String> roles;
  PicassoTheme? theme;
  String? appStoreName;
  String? appStoreId;
  String? cloudinaryName;
  String? cloudinaryAPIKey;
  String? cloudinaryUploadPreset;
  String? cloudinarySecretKey;

  // Jaywalk-specific fields
  String? appName;
  String? grafanaBaseUrl;
  String? geoUrl;
  String? appUrl;
  String? findAProtestUrl;
  String? posthogApiKey;
  String? posthogHost;
  String? locationiqApiKey;
  String? maptilerApiKey;

  Config({
    this.environment,
    this.locationBaseUrl,
    this.baseUrl,
    this.geoUrl,
    this.termsConditionsUrl,
    this.privacyPolicyUrl,
    this.deleteAccountUrl,
    this.mixpanelToken,
    this.domain,
    this.domainId,
    this.appVariant,
    this.roles = const [],
    this.theme,
    this.appStoreName,
    this.appStoreId,
    this.cloudinaryName,
    this.cloudinaryAPIKey,
    this.cloudinaryUploadPreset,
    this.cloudinarySecretKey,
    this.appName,
    this.grafanaBaseUrl,
    this.appUrl,
    this.findAProtestUrl,
    this.posthogApiKey,
    this.posthogHost,
    this.locationiqApiKey,
    this.maptilerApiKey,
  });

  void initFlavorSettings() {
    ImagesLinker().init('assets/images/');
    IconsLinker().init('assets/icons/');
  }

  factory Config.fromJson(Map<String, dynamic> json) => Config(
        environment: json['environment'],
        baseUrl: json['base_url'],
        locationBaseUrl: json['location_base_url'],
        geoUrl: json['geo_url'],
        termsConditionsUrl: json['terms_conditions_url'],
        privacyPolicyUrl: json['privacy_policy_url'],
        deleteAccountUrl: json['delete_account_url'],
        mixpanelToken: json['mixpanel_token'],
        domain: json['domain'] as String,
        domainId: json['domain-id'] as String? ?? '',
        appVariant: json['app_variant'],
        roles: json['roles'],
        theme: json['theme'] != null ? PicassoTheme.fromJson(json['theme']) : null,
        appStoreName: json['app_store_name'],
        appStoreId: json['app_store_id'],
        cloudinaryName: json['cloudinary_name'],
        cloudinaryAPIKey: json['cloudinary_api_key'],
        cloudinaryUploadPreset: json['cloudinary_upload_preset'],
        cloudinarySecretKey: json['cloudinary_secret_key'],
        appName: json['app_name'],
        grafanaBaseUrl: json['grafana_base_url'],
        appUrl: json['app_url'],
        findAProtestUrl: json['find_a_protest_url'],
        posthogApiKey: json['posthog_api_key'],
        posthogHost: json['posthog_host'],
        locationiqApiKey: json['locationiq_api_key'],
        maptilerApiKey: json['maptiler_api_key'],
      );

  Map<String, dynamic> toJson() {
    final Map<String, dynamic> data = <String, dynamic>{};
    data['environment'] = environment!.value;
    data['base_url'] = baseUrl;
    data['location_base_url'] = locationBaseUrl;
    data['geo_url'] = geoUrl;
    data['terms_conditions_url'] = termsConditionsUrl;
    data['privacy_policy_url'] = privacyPolicyUrl;
    data['delete_account_url'] = deleteAccountUrl;
    data['mixpanel_token'] = mixpanelToken;
    data['domain'] = domain;
    data['domain-id'] = domainId;
    data['app_variant'] = appVariant;
    data['roles'] = roles;
    if (theme != null) {
      data['theme'] = theme!.toJson();
    }
    data['app_store_name'] = appStoreName;
    data['app_store_id'] = appStoreId;
    data['cloudinary_name'] = cloudinaryName;
    data['cloudinary_api_key'] = cloudinaryAPIKey;
    data['cloudinary_upload_preset'] = cloudinaryUploadPreset;
    data['cloudinary_secret_key'] = cloudinarySecretKey;
    data['app_name'] = appName;
    data['grafana_base_url'] = grafanaBaseUrl;
    data['app_url'] = appUrl;
    data['find_a_protest_url'] = findAProtestUrl;
    data['posthog_api_key'] = posthogApiKey;
    data['posthog_host'] = posthogHost;
    data['locationiq_api_key'] = locationiqApiKey;
    data['maptiler_api_key'] = maptilerApiKey;
    return data;
  }

  bool get isProd => environment == Environment.prod;

  bool get isStg => environment == Environment.stg;

  bool get isDev => environment == Environment.dev;
}

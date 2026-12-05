enum CloudinaryCategories {
  quotContract('QuotationContract'), // do not split it by '_' or it will get and errors later

  reports('Reports'),

  assets('Assets'),

  issue('Issues'),

  signs('Signature'),

  techPow('TechPOW');

  const CloudinaryCategories(this.value);

  final String value;
}

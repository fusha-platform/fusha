-- CreateTable
CREATE TABLE "activity_category_translations" (
    "category_id" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "activity_category_translations_pkey" PRIMARY KEY ("category_id","locale")
);

-- AddForeignKey
ALTER TABLE "activity_category_translations" ADD CONSTRAINT "activity_category_translations_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "activity_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_category_translations" ADD CONSTRAINT "activity_category_translations_locale_fkey" FOREIGN KEY ("locale") REFERENCES "catalog_locales"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Display names of the initial categories in the four approved locales. Further names, categories
-- and locales are added as rows by later migrations.
INSERT INTO "activity_category_translations" ("category_id", "locale", "name")
SELECT c."id", t."locale", t."name"
FROM "activity_categories" c
JOIN (VALUES
  ('events', 'en', 'Events'),
  ('events', 'ar-PS', 'فعاليات'),
  ('events', 'ar-JO', 'فعاليات'),
  ('events', 'ar-SA', 'فعاليات'),
  ('experiences', 'en', 'Experiences'),
  ('experiences', 'ar-PS', 'تجارب'),
  ('experiences', 'ar-JO', 'تجارب'),
  ('experiences', 'ar-SA', 'تجارب'),
  ('family', 'en', 'Family'),
  ('family', 'ar-PS', 'عائلي'),
  ('family', 'ar-JO', 'عائلي'),
  ('family', 'ar-SA', 'عائلي'),
  ('restaurants', 'en', 'Restaurants'),
  ('restaurants', 'ar-PS', 'مطاعم'),
  ('restaurants', 'ar-JO', 'مطاعم'),
  ('restaurants', 'ar-SA', 'مطاعم'),
  ('sports', 'en', 'Sports'),
  ('sports', 'ar-PS', 'رياضة'),
  ('sports', 'ar-JO', 'رياضة'),
  ('sports', 'ar-SA', 'رياضة'),
  ('workshops', 'en', 'Workshops'),
  ('workshops', 'ar-PS', 'ورش عمل'),
  ('workshops', 'ar-JO', 'ورش عمل'),
  ('workshops', 'ar-SA', 'ورش عمل'),
  ('venues', 'en', 'Venues'),
  ('venues', 'ar-PS', 'أماكن'),
  ('venues', 'ar-JO', 'أماكن'),
  ('venues', 'ar-SA', 'أماكن')
) AS t("code", "locale", "name") ON t."code" = c."code";

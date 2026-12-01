-- CreateEnum
CREATE TYPE "ActivityStatus" AS ENUM ('Draft');

-- CreateTable
CREATE TABLE "activities" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "status" "ActivityStatus" NOT NULL DEFAULT 'Draft',
    "current_version" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_versions" (
    "id" UUID NOT NULL,
    "activity_id" UUID NOT NULL,
    "version_number" INTEGER NOT NULL,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog_locales" (
    "code" TEXT NOT NULL,
    "required_for_publication" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "catalog_locales_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "activity_localizations" (
    "version_id" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "activity_localizations_pkey" PRIMARY KEY ("version_id","locale")
);

-- CreateIndex
CREATE INDEX "activities_organization_id_created_at_idx" ON "activities"("organization_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "activity_versions_activity_id_version_number_key" ON "activity_versions"("activity_id", "version_number");

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_versions" ADD CONSTRAINT "activity_versions_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_localizations" ADD CONSTRAINT "activity_localizations_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "activity_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_localizations" ADD CONSTRAINT "activity_localizations_locale_fkey" FOREIGN KEY ("locale") REFERENCES "catalog_locales"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- The approved content locales (Phase 3). Each is required for publication. Further languages and
-- dialects are added as rows by later migrations.
INSERT INTO "catalog_locales" ("code", "required_for_publication") VALUES
  ('ar-PS', true),
  ('ar-JO', true),
  ('ar-SA', true),
  ('en', true);

-- Version history is append-only: an edit adds a version and never overwrites or removes one.
CREATE FUNCTION "catalog_history_append_only"() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "activity_versions_append_only" BEFORE UPDATE OR DELETE ON "activity_versions"
  FOR EACH ROW EXECUTE FUNCTION "catalog_history_append_only"();
CREATE TRIGGER "activity_localizations_append_only" BEFORE UPDATE OR DELETE ON "activity_localizations"
  FOR EACH ROW EXECUTE FUNCTION "catalog_history_append_only"();

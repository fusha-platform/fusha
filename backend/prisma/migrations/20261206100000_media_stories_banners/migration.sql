-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('Image', 'Video');

-- CreateEnum
CREATE TYPE "PublicationStatus" AS ENUM ('Draft', 'Published', 'Unpublished');

-- CreateTable
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL,
    "organization_id" UUID,
    "type" "MediaType" NOT NULL,
    "storage_key" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "byte_size" INTEGER,
    "width" INTEGER,
    "height" INTEGER,
    "duration_ms" INTEGER,
    "poster_storage_key" TEXT,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_version_media" (
    "version_id" UUID NOT NULL,
    "media_asset_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "is_cover" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "activity_version_media_pkey" PRIMARY KEY ("version_id","media_asset_id")
);

-- CreateTable
CREATE TABLE "stories" (
    "id" UUID NOT NULL,
    "organization_id" UUID,
    "activity_id" UUID,
    "category_id" UUID,
    "status" "PublicationStatus" NOT NULL DEFAULT 'Draft',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "starts_at" TIMESTAMPTZ(3),
    "ends_at" TIMESTAMPTZ(3),
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "stories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "story_localizations" (
    "story_id" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "title" TEXT NOT NULL,

    CONSTRAINT "story_localizations_pkey" PRIMARY KEY ("story_id","locale")
);

-- CreateTable
CREATE TABLE "story_items" (
    "id" UUID NOT NULL,
    "story_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "media_asset_id" UUID NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'Draft',
    "starts_at" TIMESTAMPTZ(3),
    "ends_at" TIMESTAMPTZ(3),

    CONSTRAINT "story_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "banners" (
    "id" UUID NOT NULL,
    "media_asset_id" UUID NOT NULL,
    "activity_id" UUID,
    "category_id" UUID,
    "status" "PublicationStatus" NOT NULL DEFAULT 'Draft',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "starts_at" TIMESTAMPTZ(3),
    "ends_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "banners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "banner_localizations" (
    "banner_id" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "title" TEXT,
    "subtitle" TEXT,
    "cta_label" TEXT,

    CONSTRAINT "banner_localizations_pkey" PRIMARY KEY ("banner_id","locale")
);

-- CreateIndex
CREATE UNIQUE INDEX "media_assets_storage_key_key" ON "media_assets"("storage_key");

-- CreateIndex
CREATE INDEX "media_assets_organization_id_created_at_idx" ON "media_assets"("organization_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "activity_version_media_version_id_position_key" ON "activity_version_media"("version_id", "position");

-- CreateIndex
CREATE INDEX "stories_organization_id_created_at_idx" ON "stories"("organization_id", "created_at");

-- CreateIndex
CREATE INDEX "stories_status_sort_order_id_idx" ON "stories"("status", "sort_order", "id");

-- CreateIndex
CREATE UNIQUE INDEX "story_items_story_id_position_key" ON "story_items"("story_id", "position");

-- CreateIndex
CREATE INDEX "banners_status_sort_order_id_idx" ON "banners"("status", "sort_order", "id");

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_version_media" ADD CONSTRAINT "activity_version_media_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "activity_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_version_media" ADD CONSTRAINT "activity_version_media_media_asset_id_fkey" FOREIGN KEY ("media_asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stories" ADD CONSTRAINT "stories_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stories" ADD CONSTRAINT "stories_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stories" ADD CONSTRAINT "stories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "activity_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "story_localizations" ADD CONSTRAINT "story_localizations_story_id_fkey" FOREIGN KEY ("story_id") REFERENCES "stories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "story_localizations" ADD CONSTRAINT "story_localizations_locale_fkey" FOREIGN KEY ("locale") REFERENCES "catalog_locales"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "story_items" ADD CONSTRAINT "story_items_story_id_fkey" FOREIGN KEY ("story_id") REFERENCES "stories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "story_items" ADD CONSTRAINT "story_items_media_asset_id_fkey" FOREIGN KEY ("media_asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "banners" ADD CONSTRAINT "banners_media_asset_id_fkey" FOREIGN KEY ("media_asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "banners" ADD CONSTRAINT "banners_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "banners" ADD CONSTRAINT "banners_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "activity_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "banner_localizations" ADD CONSTRAINT "banner_localizations_banner_id_fkey" FOREIGN KEY ("banner_id") REFERENCES "banners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "banner_localizations" ADD CONSTRAINT "banner_localizations_locale_fkey" FOREIGN KEY ("locale") REFERENCES "catalog_locales"("code") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Media assets and gallery rows are write-once: published versions reference them, so changing one
-- would change what customers see.
CREATE TRIGGER "media_assets_append_only" BEFORE UPDATE OR DELETE ON "media_assets"
  FOR EACH ROW EXECUTE FUNCTION "catalog_history_append_only"();
CREATE TRIGGER "activity_version_media_append_only" BEFORE UPDATE OR DELETE ON "activity_version_media"
  FOR EACH ROW EXECUTE FUNCTION "catalog_history_append_only"();

-- At most one cover per version.
CREATE UNIQUE INDEX "activity_version_media_one_cover_key"
  ON "activity_version_media"("version_id") WHERE "is_cover";

ALTER TABLE "media_assets"
  ADD CONSTRAINT "media_assets_dimensions_check" CHECK (
    ("width" IS NULL OR "width" > 0) AND ("height" IS NULL OR "height" > 0)
    AND ("duration_ms" IS NULL OR "duration_ms" > 0) AND ("byte_size" IS NULL OR "byte_size" > 0)),
  ADD CONSTRAINT "media_assets_type_check" CHECK (
    ("type" = 'Image' AND "width" IS NOT NULL AND "height" IS NOT NULL)
    OR ("type" = 'Video' AND "duration_ms" IS NOT NULL));

ALTER TABLE "activity_version_media"
  ADD CONSTRAINT "activity_version_media_position_check" CHECK ("position" >= 0);

-- A story or banner targets exactly one activity or one category.
ALTER TABLE "stories"
  ADD CONSTRAINT "stories_one_target_check" CHECK (("activity_id" IS NULL) <> ("category_id" IS NULL)),
  ADD CONSTRAINT "stories_owner_check" CHECK ("activity_id" IS NULL OR "organization_id" IS NOT NULL),
  ADD CONSTRAINT "stories_window_check" CHECK ("starts_at" IS NULL OR "ends_at" IS NULL OR "ends_at" > "starts_at");
ALTER TABLE "banners"
  ADD CONSTRAINT "banners_one_target_check" CHECK (("activity_id" IS NULL) <> ("category_id" IS NULL)),
  ADD CONSTRAINT "banners_window_check" CHECK ("starts_at" IS NULL OR "ends_at" IS NULL OR "ends_at" > "starts_at");
ALTER TABLE "story_items"
  ADD CONSTRAINT "story_items_duration_check" CHECK ("duration_ms" > 0),
  ADD CONSTRAINT "story_items_position_check" CHECK ("position" >= 0),
  ADD CONSTRAINT "story_items_window_check" CHECK ("starts_at" IS NULL OR "ends_at" IS NULL OR "ends_at" > "starts_at");

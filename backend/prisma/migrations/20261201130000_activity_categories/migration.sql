-- CreateEnum
CREATE TYPE "ActivityCategoryStatus" AS ENUM ('Active', 'Disabled');

-- CreateEnum
CREATE TYPE "ActivityCategoryRole" AS ENUM ('Primary', 'Secondary');

-- CreateTable
CREATE TABLE "activity_categories" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "status" "ActivityCategoryStatus" NOT NULL DEFAULT 'Active',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "activity_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_version_categories" (
    "version_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "role" "ActivityCategoryRole" NOT NULL,

    CONSTRAINT "activity_version_categories_pkey" PRIMARY KEY ("version_id","category_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "activity_categories_code_key" ON "activity_categories"("code");

-- AddForeignKey
ALTER TABLE "activity_version_categories" ADD CONSTRAINT "activity_version_categories_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "activity_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_version_categories" ADD CONSTRAINT "activity_version_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "activity_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- At most one Primary Category per version.
CREATE UNIQUE INDEX "activity_version_categories_one_primary_key"
  ON "activity_version_categories"("version_id") WHERE "role" = 'Primary';

-- The approved initial categories (Phase 3). Later categories are added, disabled or re-enabled as
-- rows by later migrations.
INSERT INTO "activity_categories" ("id", "code", "updated_at") VALUES
  (gen_random_uuid(), 'events', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'experiences', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'family', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'restaurants', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'sports', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'workshops', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'venues', CURRENT_TIMESTAMP);

-- Category assignments are version history: append-only.
CREATE TRIGGER "activity_version_categories_append_only" BEFORE UPDATE OR DELETE ON "activity_version_categories"
  FOR EACH ROW EXECUTE FUNCTION "catalog_history_append_only"();

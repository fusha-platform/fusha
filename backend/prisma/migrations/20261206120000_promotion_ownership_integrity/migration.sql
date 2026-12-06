-- Ownership integrity of promotions, enforced in the database (the services check the same rules).
-- Existing rows are not rescanned; the checks apply to every later INSERT and to updates of the
-- columns they read.

-- A banner shows platform-owned media only.
CREATE FUNCTION "banners_media_platform_check"() RETURNS trigger AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "media_assets" WHERE "id" = NEW."media_asset_id" AND "organization_id" IS NULL
  ) THEN
    RAISE EXCEPTION 'banner media must be platform-owned' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER "banners_media_platform" BEFORE INSERT OR UPDATE OF "media_asset_id" ON "banners"
  FOR EACH ROW EXECUTE FUNCTION "banners_media_platform_check"();

-- A story item shows media owned by the story's owner (null owner = platform).
CREATE FUNCTION "story_items_media_owner_check"() RETURNS trigger AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "stories" s JOIN "media_assets" m ON m."id" = NEW."media_asset_id"
    WHERE s."id" = NEW."story_id" AND s."organization_id" IS NOT DISTINCT FROM m."organization_id"
  ) THEN
    RAISE EXCEPTION 'story item media must belong to the story owner' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER "story_items_media_owner" BEFORE INSERT OR UPDATE OF "story_id", "media_asset_id" ON "story_items"
  FOR EACH ROW EXECUTE FUNCTION "story_items_media_owner_check"();

-- An organization story targets an activity of the same organization.
CREATE FUNCTION "stories_activity_owner_check"() RETURNS trigger AS $$
BEGIN
  IF NEW."activity_id" IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM "activities"
    WHERE "id" = NEW."activity_id" AND "organization_id" IS NOT DISTINCT FROM NEW."organization_id"
  ) THEN
    RAISE EXCEPTION 'story activity must belong to the story organization' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER "stories_activity_owner" BEFORE INSERT OR UPDATE OF "activity_id", "organization_id" ON "stories"
  FOR EACH ROW EXECUTE FUNCTION "stories_activity_owner_check"();

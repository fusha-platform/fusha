-- A storage key lives under its owner's prefix: platform assets under platform/, an organization's
-- under organizations/{id}/. Only a video has a poster.
ALTER TABLE "media_assets"
  ADD CONSTRAINT "media_assets_key_owner_check" CHECK (
    CASE WHEN "organization_id" IS NULL
      THEN starts_with("storage_key", 'platform/')
        AND ("poster_storage_key" IS NULL OR starts_with("poster_storage_key", 'platform/'))
      ELSE starts_with("storage_key", 'organizations/' || "organization_id"::text || '/')
        AND ("poster_storage_key" IS NULL
          OR starts_with("poster_storage_key", 'organizations/' || "organization_id"::text || '/'))
    END),
  ADD CONSTRAINT "media_assets_poster_check" CHECK ("poster_storage_key" IS NULL OR "type" = 'Video');

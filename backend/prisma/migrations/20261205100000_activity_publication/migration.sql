-- AlterEnum (the new values are not used in this migration)
ALTER TYPE "ActivityStatus" ADD VALUE 'Submitted';
ALTER TYPE "ActivityStatus" ADD VALUE 'Published';
ALTER TYPE "ActivityStatus" ADD VALUE 'Unpublished';

-- AlterTable
ALTER TABLE "activities" ADD COLUMN "published_version_id" UUID, ADD COLUMN "published_at" TIMESTAMPTZ(3);
ALTER TABLE "activity_versions" ADD COLUMN "branch_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "activities_published_version_id_key" ON "activities"("published_version_id");
CREATE INDEX "activities_status_published_at_id_idx" ON "activities"("status", "published_at", "id");

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_published_version_id_fkey" FOREIGN KEY ("published_version_id") REFERENCES "activity_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "activity_versions" ADD CONSTRAINT "activity_versions_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

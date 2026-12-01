-- CreateEnum
CREATE TYPE "PlatformRole" AS ENUM ('Admin', 'SuperAdmin');

-- CreateEnum
CREATE TYPE "RoleAssignmentStatus" AS ENUM ('Active', 'Revoked');

-- CreateEnum
CREATE TYPE "RoleRequestAction" AS ENUM ('grant', 'revoke');

-- CreateEnum
CREATE TYPE "RoleRequestStatus" AS ENUM ('Pending', 'Approved', 'Rejected', 'Cancelled');

-- CreateEnum
CREATE TYPE "OrganizationType" AS ENUM ('Business', 'Organizer');

-- CreateEnum
CREATE TYPE "OrganizationStatus" AS ENUM ('Approved', 'Suspended');

-- CreateEnum
CREATE TYPE "MembershipRole" AS ENUM ('Owner', 'Staff');

-- CreateEnum
CREATE TYPE "MembershipStatus" AS ENUM ('Pending', 'Active', 'Suspended', 'Revoked');

-- CreateEnum
CREATE TYPE "BranchStatus" AS ENUM ('Active', 'Inactive', 'Suspended');

-- CreateEnum
CREATE TYPE "ProviderApplicationStatus" AS ENUM ('Draft', 'PendingReview', 'ChangesRequested', 'Approved', 'Rejected', 'Withdrawn');

-- CreateEnum
CREATE TYPE "ReviewDecision" AS ENUM ('Approved', 'Rejected', 'ChangesRequested');

-- CreateEnum
CREATE TYPE "AuditActorType" AS ENUM ('user', 'system');

-- CreateTable
CREATE TABLE "platform_role_assignments" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role" "PlatformRole" NOT NULL,
    "status" "RoleAssignmentStatus" NOT NULL DEFAULT 'Active',
    "granted_by_id" UUID,
    "approved_by_id" UUID,
    "granted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_by_id" UUID,
    "revoked_at" TIMESTAMPTZ(3),

    CONSTRAINT "platform_role_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_role_requests" (
    "id" UUID NOT NULL,
    "action" "RoleRequestAction" NOT NULL,
    "role" "PlatformRole" NOT NULL,
    "target_user_id" UUID NOT NULL,
    "requested_by_id" UUID NOT NULL,
    "status" "RoleRequestStatus" NOT NULL DEFAULT 'Pending',
    "reason" TEXT,
    "decided_by_id" UUID,
    "decided_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_role_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizations" (
    "id" UUID NOT NULL,
    "type" "OrganizationType" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "contact_email" TEXT,
    "contact_phone" TEXT,
    "status" "OrganizationStatus" NOT NULL DEFAULT 'Approved',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "memberships" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role" "MembershipRole" NOT NULL,
    "status" "MembershipStatus" NOT NULL,
    "invited_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branches" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "phone_number" TEXT,
    "country" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "area" TEXT,
    "address_line" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "status" "BranchStatus" NOT NULL DEFAULT 'Active',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_applications" (
    "id" UUID NOT NULL,
    "applicant_user_id" UUID NOT NULL,
    "organization_type" "OrganizationType" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "contact_email" TEXT,
    "contact_phone" TEXT,
    "status" "ProviderApplicationStatus" NOT NULL DEFAULT 'Draft',
    "organization_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "decided_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "provider_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_application_reviews" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "reviewer_user_id" UUID NOT NULL,
    "decision" "ReviewDecision" NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "provider_application_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_records" (
    "id" UUID NOT NULL,
    "actor_type" "AuditActorType" NOT NULL,
    "actor_id" UUID,
    "action" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" UUID NOT NULL,
    "previous_state" JSONB,
    "new_state" JSONB,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "platform_role_assignments_user_id_idx" ON "platform_role_assignments"("user_id");

-- CreateIndex
CREATE INDEX "platform_role_requests_status_created_at_idx" ON "platform_role_requests"("status", "created_at");

-- CreateIndex
CREATE INDEX "memberships_organization_id_created_at_idx" ON "memberships"("organization_id", "created_at");

-- CreateIndex
CREATE INDEX "memberships_user_id_idx" ON "memberships"("user_id");

-- CreateIndex
CREATE INDEX "branches_organization_id_created_at_idx" ON "branches"("organization_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "provider_applications_organization_id_key" ON "provider_applications"("organization_id");

-- CreateIndex
CREATE INDEX "provider_applications_status_created_at_idx" ON "provider_applications"("status", "created_at");

-- CreateIndex
CREATE INDEX "provider_applications_applicant_user_id_created_at_idx" ON "provider_applications"("applicant_user_id", "created_at");

-- CreateIndex
CREATE INDEX "provider_application_reviews_application_id_created_at_idx" ON "provider_application_reviews"("application_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_records_target_type_target_id_created_at_idx" ON "audit_records"("target_type", "target_id", "created_at");

-- AddForeignKey
ALTER TABLE "platform_role_assignments" ADD CONSTRAINT "platform_role_assignments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branches" ADD CONSTRAINT "branches_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_applications" ADD CONSTRAINT "provider_applications_applicant_user_id_fkey" FOREIGN KEY ("applicant_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_applications" ADD CONSTRAINT "provider_applications_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_application_reviews" ADD CONSTRAINT "provider_application_reviews_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "provider_applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Hand-written invariants (not expressible in the Prisma schema).

-- At most one active grant of each platform role per user.
CREATE UNIQUE INDEX "platform_role_assignments_active_key"
  ON "platform_role_assignments"("user_id", "role") WHERE "status" = 'Active';

-- At most one pending request per target user and role.
CREATE UNIQUE INDEX "platform_role_requests_pending_key"
  ON "platform_role_requests"("target_user_id", "role") WHERE "status" = 'Pending';

-- At most one non-revoked membership per user and organization.
CREATE UNIQUE INDEX "memberships_current_key"
  ON "memberships"("organization_id", "user_id") WHERE "status" <> 'Revoked';

-- At most one open application per applicant and organization type.
CREATE UNIQUE INDEX "provider_applications_open_key"
  ON "provider_applications"("applicant_user_id", "organization_type")
  WHERE "status" IN ('Draft', 'PendingReview', 'ChangesRequested');

-- Only Business organizations have branches (A3 decision, register §7).
CREATE FUNCTION "branches_require_business"() RETURNS trigger AS $$
BEGIN
  IF (SELECT "type" FROM "organizations" WHERE "id" = NEW."organization_id") <> 'Business' THEN
    RAISE EXCEPTION 'branches belong to Business organizations only';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER "branches_require_business" BEFORE INSERT OR UPDATE OF "organization_id" ON "branches"
  FOR EACH ROW EXECUTE FUNCTION "branches_require_business"();

-- Audit records are append-only.
CREATE FUNCTION "audit_records_append_only"() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_records is append-only';
END $$ LANGUAGE plpgsql;
CREATE TRIGGER "audit_records_append_only" BEFORE UPDATE OR DELETE ON "audit_records"
  FOR EACH ROW EXECUTE FUNCTION "audit_records_append_only"();

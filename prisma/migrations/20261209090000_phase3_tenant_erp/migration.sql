CREATE TYPE "BillingInterval" AS ENUM ('ONE_TIME', 'WEEKLY', 'MONTHLY', 'YEARLY');

ALTER TABLE "DanceClass"
RENAME COLUMN "partnerMode" TO "roleMode";

ALTER TABLE "DanceClass"
ADD COLUMN "maxRoleImbalance" INTEGER;

ALTER TABLE "ClassSchedule"
RENAME COLUMN "weekday" TO "dayOfWeek";

ALTER TABLE "ClassSchedule"
ADD COLUMN "teacherMemberId" TEXT,
ADD COLUMN "durationHours" DOUBLE PRECISION NOT NULL DEFAULT 1,
ADD COLUMN "maxCapacity" INTEGER,
ADD COLUMN "maxLeaders" INTEGER,
ADD COLUMN "maxFollowers" INTEGER;

ALTER TABLE "ClassSchedule"
ADD CONSTRAINT "ClassSchedule_teacherMemberId_fkey"
FOREIGN KEY ("teacherMemberId") REFERENCES "SchoolMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PricingPlan"
RENAME COLUMN "mode" TO "billingType";

ALTER TABLE "PricingPlan"
RENAME COLUMN "durationDays" TO "validityDays";

ALTER TABLE "PricingPlan"
ADD COLUMN "description" TEXT,
ADD COLUMN "billingInterval" "BillingInterval" NOT NULL DEFAULT 'ONE_TIME',
ADD COLUMN "includedFixedSchedules" INTEGER,
ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "StudentSubscription"
ADD COLUMN "fixedSchedulesLeft" INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX "ClassSession_scheduleId_startsAt_key"
ON "ClassSession"("scheduleId", "startsAt");
# DanceHub Platform

## Stack

- Next.js App Router with strict TypeScript.
- PostgreSQL on Neon, accessed through Prisma ORM.
- Tailwind CSS for application styling.
- Import the shared Prisma instance from `@/lib/db`; never create route-local clients.
- Make schema changes only in `prisma/schema.prisma` and ship them as Prisma migrations.

## Multi-Tenant Domain

- Global entities have no `schoolId`: `User`, `TeacherProfile`, `StudentProfile`, and `DanceStyle`.
- Tenant-local entities require `schoolId`: `Room`, `DanceClass`, `ClassSchedule`, `ClassSession`, `PricingPlan`, `StudentSubscription`, and `Transaction`.
- `SchoolMember` links a global `User` to a `School` and a `SchoolRole`: `SCHOOL_ADMIN`, `STAFF`, `TEACHER`, or `STUDENT`. A user may hold multiple roles across schools.
- Every internal query or mutation in `/api/tenant/*` and every internal Server Action must derive its active `schoolId` and `role` from the authenticated server session. Never trust tenant context supplied by the client.
- Check the user's active `SchoolMember` in the database and require `isActive = true` before accessing tenant data.

## Public Marketplace

- `/api/discover/*` and public marketplace views may only expose schools with `isPublic = true` and `status = ACTIVE`.
- Public class results must also require `DanceClass.visibility = PUBLIC`. Never expose `INTERNAL` or `HIDDEN` classes publicly.

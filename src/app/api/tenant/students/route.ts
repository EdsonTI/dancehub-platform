import { prisma } from '@/lib/db';
import { invalidBody, readJsonObject, tenantRoute } from '@/lib/tenant-api';

export async function GET() {
  return tenantRoute(async ({ schoolId }) => {
    const students = await prisma.schoolMember.findMany({
      where: { schoolId, role: 'STUDENT', isActive: true },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            studentProfile: { select: { id: true, phone: true } },
            subscriptions: {
              where: { schoolId, status: 'ACTIVE' },
              include: {
                pricingPlan: { select: { id: true, name: true, billingType: true } },
              },
              orderBy: { startsAt: 'desc' },
            },
          },
        },
      },
      orderBy: [{ user: { name: 'asc' } }, { createdAt: 'desc' }],
    });
    return Response.json({ students });
  });
}

export async function POST(request: Request) {
  return tenantRoute(async ({ schoolId }) => {
    const body = await readJsonObject(request);
    if (!body || typeof body.email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()) ||
      (body.name !== undefined && body.name !== null && typeof body.name !== 'string') ||
      (body.pricingPlanId !== undefined && body.pricingPlanId !== null && typeof body.pricingPlanId !== 'string')) {
      return invalidBody();
    }

    const email = body.email.trim().toLowerCase();
    const name = typeof body.name === 'string' ? body.name.trim() || null : null;
    const pricingPlanId = typeof body.pricingPlanId === 'string' ? body.pricingPlanId : null;
    const result = await prisma.$transaction(async (transaction) => {
      const plan = pricingPlanId
        ? await transaction.pricingPlan.findFirst({ where: { id: pricingPlanId, schoolId, isActive: true } })
        : null;
      if (pricingPlanId && !plan) return { error: 'Active pricing plan not found.' as const };

      const user = await transaction.user.upsert({
        where: { email },
        create: { email, name },
        update: {},
        select: { id: true, email: true, name: true },
      });
      const profile = await transaction.studentProfile.upsert({
        where: { userId: user.id },
        create: { userId: user.id },
        update: {},
        select: { id: true },
      });
      const existingMember = await transaction.schoolMember.findUnique({
        where: { userId_schoolId_role: { userId: user.id, schoolId, role: 'STUDENT' } },
        select: { id: true },
      });
      const membership = existingMember
        ? await transaction.schoolMember.update({
          where: { id: existingMember.id },
          data: { isActive: true },
          select: { id: true, role: true, isActive: true },
        })
        : await transaction.schoolMember.create({
          data: { userId: user.id, schoolId, role: 'STUDENT', isActive: true },
          select: { id: true, role: true, isActive: true },
        });

      let subscription = null;
      if (plan) {
        const startsAt = new Date();
        const endsAt = plan.validityDays === null
          ? null
          : new Date(startsAt.getTime() + plan.validityDays * 24 * 60 * 60 * 1000);
        subscription = await transaction.studentSubscription.create({
          data: {
            schoolId,
            userId: user.id,
            studentId: profile.id,
            pricingPlanId: plan.id,
            hoursBalance: plan.includedHours ?? 0,
            sessionsLeft: plan.includedSessions ?? 0,
            fixedSchedulesLeft: plan.includedFixedSchedules ?? 0,
            startsAt,
            endsAt,
          },
          select: {
            id: true,
            hoursBalance: true,
            sessionsLeft: true,
            fixedSchedulesLeft: true,
            startsAt: true,
            endsAt: true,
          },
        });
        await transaction.transaction.create({
          data: {
            schoolId,
            userId: user.id,
            subscriptionId: subscription.id,
            type: 'SUBSCRIPTION',
            status: 'PENDING',
            amount: plan.price,
          },
        });
      }
      return { user, membership, subscription };
    });

    if ('error' in result) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ student: result }, { status: 201 });
  });
}
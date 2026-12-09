import { prisma } from '@/lib/db';
import { invalidBody, readJsonObject, tenantRoute } from '@/lib/tenant-api';

const billingTypes = ['INCLUDED_HOURS', 'INCLUDED_SESSIONS', 'FIXED_SCHEDULE', 'FLAT_FEE'] as const;
const billingIntervals = ['ONE_TIME', 'WEEKLY', 'MONTHLY', 'YEARLY'] as const;

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  return tenantRoute(async ({ schoolId }) => {
    const { id } = await params;
    const body = await readJsonObject(request);
    if (!body) return invalidBody();
    const data: {
      name?: string;
      description?: string | null;
      price?: number;
      billingType?: (typeof billingTypes)[number];
      billingInterval?: (typeof billingIntervals)[number];
      includedHours?: number | null;
      includedSessions?: number | null;
      includedFixedSchedules?: number | null;
      validityDays?: number | null;
      isActive?: boolean;
    } = {};
    if ('name' in body) {
      if (typeof body.name !== 'string' || !body.name.trim()) return invalidBody();
      data.name = body.name.trim();
    }
    if ('description' in body) {
      if (body.description !== null && typeof body.description !== 'string') return invalidBody();
      data.description = typeof body.description === 'string' ? body.description.trim() || null : null;
    }
    if ('price' in body) {
      if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price < 0) return invalidBody();
      data.price = body.price;
    }
    if ('billingType' in body) {
      if (typeof body.billingType !== 'string' || !billingTypes.includes(body.billingType as (typeof billingTypes)[number])) return invalidBody();
      data.billingType = body.billingType as (typeof billingTypes)[number];
    }
    if ('billingInterval' in body) {
      if (typeof body.billingInterval !== 'string' || !billingIntervals.includes(body.billingInterval as (typeof billingIntervals)[number])) return invalidBody();
      data.billingInterval = body.billingInterval as (typeof billingIntervals)[number];
    }
    for (const field of ['includedHours', 'includedSessions', 'includedFixedSchedules', 'validityDays'] as const) {
      if (field in body) {
        const value = body[field];
        if (value !== null && (typeof value !== 'number' || !Number.isInteger(value) || value < 0)) return invalidBody();
        data[field] = value as number | null;
      }
    }
    if ('isActive' in body) {
      if (typeof body.isActive !== 'boolean') return invalidBody();
      data.isActive = body.isActive;
    }
    if (!Object.keys(data).length) return invalidBody();

    const result = await prisma.pricingPlan.updateMany({ where: { id, schoolId }, data });
    if (!result.count) return Response.json({ error: 'Pricing plan not found.' }, { status: 404 });
    const pricingPlan = await prisma.pricingPlan.findFirst({ where: { id, schoolId } });
    return Response.json({ pricingPlan });
  });
}
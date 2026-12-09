import { prisma } from '@/lib/db';
import { invalidBody, readJsonObject, tenantRoute } from '@/lib/tenant-api';

const billingTypes = ['INCLUDED_HOURS', 'INCLUDED_SESSIONS', 'FIXED_SCHEDULE', 'FLAT_FEE'] as const;
const billingIntervals = ['ONE_TIME', 'WEEKLY', 'MONTHLY', 'YEARLY'] as const;

export async function GET() {
  return tenantRoute(async ({ schoolId }) => {
    const pricingPlans = await prisma.pricingPlan.findMany({
      where: { schoolId },
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });
    return Response.json({ pricingPlans });
  });
}

function parsePlan(body: Record<string, unknown>, partial: boolean) {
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
    if (typeof body.name !== 'string' || !body.name.trim()) return null;
    data.name = body.name.trim();
  } else if (!partial) return null;
  if ('description' in body) {
    if (body.description !== null && typeof body.description !== 'string') return null;
    data.description = typeof body.description === 'string' ? body.description.trim() || null : null;
  }
  if ('price' in body) {
    if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price < 0) return null;
    data.price = body.price;
  }
  if ('billingType' in body) {
    if (typeof body.billingType !== 'string' || !billingTypes.includes(body.billingType as (typeof billingTypes)[number])) return null;
    data.billingType = body.billingType as (typeof billingTypes)[number];
  } else if (!partial) return null;
  if ('billingInterval' in body) {
    if (typeof body.billingInterval !== 'string' || !billingIntervals.includes(body.billingInterval as (typeof billingIntervals)[number])) return null;
    data.billingInterval = body.billingInterval as (typeof billingIntervals)[number];
  }
  for (const field of ['includedHours', 'includedSessions', 'includedFixedSchedules', 'validityDays'] as const) {
    if (field in body) {
      const value = body[field];
      if (value !== null && (typeof value !== 'number' || !Number.isInteger(value) || value < 0)) return null;
      data[field] = value as number | null;
    }
  }
  if ('isActive' in body) {
    if (typeof body.isActive !== 'boolean') return null;
    data.isActive = body.isActive;
  }
  if (!partial && (typeof data.price !== 'number')) return null;
  return data;
}

export async function POST(request: Request) {
  return tenantRoute(async ({ schoolId }) => {
    const body = await readJsonObject(request);
    if (!body) return invalidBody();
    const data = parsePlan(body, false);
    if (!data?.name || !data.billingType || typeof data.price !== 'number') return invalidBody();
    const pricingPlan = await prisma.pricingPlan.create({
      data: {
        ...data,
        name: data.name,
        billingType: data.billingType,
        price: data.price,
        schoolId,
      },
    });
    return Response.json({ pricingPlan }, { status: 201 });
  });
}
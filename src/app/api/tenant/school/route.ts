import { prisma } from '@/lib/db';
import { invalidBody, isRecord, readJsonObject, tenantRoute } from '@/lib/tenant-api';

const schoolFields = {
  name: true,
  slug: true,
  description: true,
  city: true,
  primaryColor: true,
  logoUrl: true,
  isPublic: true,
  status: true,
} as const;

export async function GET() {
  return tenantRoute(async ({ schoolId }) => {
    const school = await prisma.school.findUnique({
      where: { id: schoolId },
      select: schoolFields,
    });
    if (!school) return Response.json({ error: 'School not found.' }, { status: 404 });
    return Response.json({ school });
  });
}

export async function PATCH(request: Request) {
  return tenantRoute(async ({ schoolId }) => {
    const body = await readJsonObject(request);
    if (!body) return invalidBody();

    const data: {
      name?: string;
      description?: string | null;
      city?: string | null;
      primaryColor?: string | null;
      logoUrl?: string | null;
      isPublic?: boolean;
    } = {};
    if ('name' in body) {
      if (typeof body.name !== 'string' || !body.name.trim()) return invalidBody();
      data.name = body.name.trim();
    }
    for (const field of ['description', 'city', 'primaryColor', 'logoUrl'] as const) {
      if (field in body) {
        const value = body[field];
        if (value !== null && typeof value !== 'string') return invalidBody();
        data[field] = typeof value === 'string' ? value.trim() || null : null;
      }
    }
    if ('isPublic' in body) {
      if (typeof body.isPublic !== 'boolean') return invalidBody();
      const current = await prisma.school.findUnique({
        where: { id: schoolId },
        select: { status: true, isPublic: true },
      });
      if (!current) return Response.json({ error: 'School not found.' }, { status: 404 });
      if (current.status !== 'ACTIVE' && body.isPublic !== current.isPublic) {
        return Response.json({ error: 'Only active schools can change public visibility.' }, { status: 409 });
      }
      if (current.status === 'ACTIVE') data.isPublic = body.isPublic;
    }
    if (!Object.keys(data).length || !isRecord(data)) return invalidBody();

    const school = await prisma.school.update({
      where: { id: schoolId },
      data,
      select: schoolFields,
    });
    return Response.json({ school });
  });
}
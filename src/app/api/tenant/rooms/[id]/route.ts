import { prisma } from '@/lib/db';
import { invalidBody, readJsonObject, tenantRoute } from '@/lib/tenant-api';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  return tenantRoute(async ({ schoolId }) => {
    const { id } = await params;
    const body = await readJsonObject(request);
    if (!body) return invalidBody();
    const data: { name?: string; capacity?: number | null } = {};
    if ('name' in body) {
      if (typeof body.name !== 'string' || !body.name.trim()) return invalidBody();
      data.name = body.name.trim();
    }
    if ('capacity' in body) {
      if (body.capacity !== null &&
        (typeof body.capacity !== 'number' || !Number.isInteger(body.capacity) || body.capacity < 1)) {
        return invalidBody();
      }
      data.capacity = body.capacity as number | null;
    }
    if (!Object.keys(data).length) return invalidBody();

    const result = await prisma.room.updateMany({ where: { id, schoolId }, data });
    if (!result.count) return Response.json({ error: 'Room not found.' }, { status: 404 });
    const room = await prisma.room.findFirst({ where: { id, schoolId } });
    return Response.json({ room });
  });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  return tenantRoute(async ({ schoolId }) => {
    const { id } = await params;
    const result = await prisma.room.deleteMany({ where: { id, schoolId } });
    if (!result.count) return Response.json({ error: 'Room not found.' }, { status: 404 });
    return Response.json({ success: true });
  });
}
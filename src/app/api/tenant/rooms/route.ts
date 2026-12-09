import { prisma } from '@/lib/db';
import { invalidBody, readJsonObject, tenantRoute } from '@/lib/tenant-api';

export async function GET() {
  return tenantRoute(async ({ schoolId }) => {
    const rooms = await prisma.room.findMany({
      where: { schoolId },
      orderBy: { name: 'asc' },
    });
    return Response.json({ rooms });
  });
}

export async function POST(request: Request) {
  return tenantRoute(async ({ schoolId }) => {
    const body = await readJsonObject(request);
    if (!body || typeof body.name !== 'string' || !body.name.trim()) return invalidBody();
    if (body.capacity !== undefined && body.capacity !== null &&
      (typeof body.capacity !== 'number' || !Number.isInteger(body.capacity) || body.capacity < 1)) {
      return invalidBody();
    }
    const room = await prisma.room.create({
      data: {
        schoolId,
        name: body.name.trim(),
        capacity: typeof body.capacity === 'number' ? body.capacity : null,
      },
    });
    return Response.json({ room }, { status: 201 });
  });
}
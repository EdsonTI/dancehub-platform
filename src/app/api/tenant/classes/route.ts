import { prisma } from '@/lib/db';
import { invalidBody, readJsonObject, tenantRoute } from '@/lib/tenant-api';
import { parseClassUpdate } from '@/lib/tenant-validation';

export async function GET() {
  return tenantRoute(async ({ schoolId }) => {
    const classes = await prisma.danceClass.findMany({
      where: { schoolId },
      include: {
        danceStyle: { select: { id: true, name: true } },
        schedules: { include: { room: { select: { id: true, name: true } } } },
      },
      orderBy: { name: 'asc' },
    });
    return Response.json({ classes });
  });
}

export async function POST(request: Request) {
  return tenantRoute(async ({ schoolId }) => {
    const body = await readJsonObject(request);
    if (!body) return invalidBody();
    const data = parseClassUpdate(body, false);
    if (!data?.name) return invalidBody();
    if (data.danceStyleId && !(await prisma.danceStyle.findUnique({ where: { id: data.danceStyleId }, select: { id: true } }))) {
      return Response.json({ error: 'Dance style not found.' }, { status: 400 });
    }
    const danceClass = await prisma.danceClass.create({ data: { ...data, name: data.name, schoolId } });
    return Response.json({ danceClass }, { status: 201 });
  });
}
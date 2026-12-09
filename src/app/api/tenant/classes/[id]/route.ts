import { prisma } from '@/lib/db';
import { invalidBody, readJsonObject, tenantRoute } from '@/lib/tenant-api';
import { parseClassUpdate } from '@/lib/tenant-validation';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  return tenantRoute(async ({ schoolId }) => {
    const { id } = await params;
    const body = await readJsonObject(request);
    if (!body) return invalidBody();
    const data = parseClassUpdate(body);
    if (!data || !Object.keys(data).length) return invalidBody();
    if (data.danceStyleId && !(await prisma.danceStyle.findUnique({ where: { id: data.danceStyleId }, select: { id: true } }))) {
      return Response.json({ error: 'Dance style not found.' }, { status: 400 });
    }
    const result = await prisma.danceClass.updateMany({ where: { id, schoolId }, data });
    if (!result.count) return Response.json({ error: 'Class not found.' }, { status: 404 });
    const danceClass = await prisma.danceClass.findFirst({ where: { id, schoolId } });
    return Response.json({ danceClass });
  });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  return tenantRoute(async ({ schoolId }) => {
    const { id } = await params;
    const existing = await prisma.danceClass.findFirst({
      where: { id, schoolId },
      select: { id: true, _count: { select: { sessions: true } } },
    });
    if (!existing) return Response.json({ error: 'Class not found.' }, { status: 404 });
    if (existing._count.sessions) {
      return Response.json({ error: 'Classes with calendar sessions cannot be deleted.' }, { status: 409 });
    }
    const result = await prisma.danceClass.deleteMany({ where: { id, schoolId } });
    if (!result.count) return Response.json({ error: 'Class not found.' }, { status: 404 });
    return Response.json({ success: true });
  });
}
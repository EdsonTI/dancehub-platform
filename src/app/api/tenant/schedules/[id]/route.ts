import { prisma } from '@/lib/db';
import { tenantRoute } from '@/lib/tenant-api';

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, { params }: RouteContext) {
  return tenantRoute(async ({ schoolId }) => {
    const { id } = await params;
    const result = await prisma.classSchedule.deleteMany({ where: { id, schoolId } });
    if (!result.count) return Response.json({ error: 'Schedule not found.' }, { status: 404 });
    return Response.json({ success: true });
  });
}
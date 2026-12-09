import { AuthError, requireSuperAdmin } from '@/lib/tenant';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    await requireSuperAdmin();
    const schools = await prisma.school.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        isPublic: true,
        city: true,
        createdAt: true,
        _count: { select: { members: true, danceClasses: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return Response.json({ schools });
  } catch (error) {
    if (error instanceof AuthError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: 'Unable to list schools.' }, { status: 500 });
  }
}

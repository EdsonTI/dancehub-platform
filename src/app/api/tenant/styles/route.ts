import { prisma } from '@/lib/db';
import { tenantRoute } from '@/lib/tenant-api';

export async function GET() {
  return tenantRoute(async () => {
    const styles = await prisma.danceStyle.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true },
    });
    return Response.json({ styles });
  });
}
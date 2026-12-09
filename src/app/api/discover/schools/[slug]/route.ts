import { connection } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  await connection();
  const { slug } = await params;
  const school = await prisma.school.findFirst({
    where: { slug, status: 'ACTIVE', isPublic: true },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      address: true,
      city: true,
      logoUrl: true,
      primaryColor: true,
      danceClasses: {
        where: { visibility: 'PUBLIC', isActive: true },
        select: {
          id: true,
          name: true,
          description: true,
          level: true,
          partnerMode: true,
          danceStyle: { select: { id: true, name: true, slug: true } },
          schedules: {
            select: { id: true, weekday: true, startTime: true, endTime: true },
            orderBy: [{ weekday: 'asc' }, { startTime: 'asc' }],
          },
          sessions: {
            where: { startsAt: { gt: new Date() }, status: { not: 'CANCELLED' } },
            select: { id: true, startsAt: true, endsAt: true, status: true },
            orderBy: { startsAt: 'asc' },
          },
        },
        orderBy: { name: 'asc' },
      },
    },
  });

  if (!school) return Response.json({ error: 'School not found.' }, { status: 404 });

  return Response.json({
    school: {
      ...school,
      danceClasses: school.danceClasses.map(({ partnerMode, ...danceClass }) => ({
        ...danceClass,
        roleMode: partnerMode,
      })),
    },
  });
}

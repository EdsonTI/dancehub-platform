import { prisma } from '@/lib/db';

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const city = searchParams.get('city')?.trim();
  const search = searchParams.get('search')?.trim();

  const schools = await prisma.school.findMany({
    where: {
      status: 'ACTIVE',
      isPublic: true,
      ...(city ? { city: { contains: city, mode: 'insensitive' as const } } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { description: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      city: true,
      logoUrl: true,
      primaryColor: true,
      danceClasses: {
        where: { visibility: 'PUBLIC', isActive: true },
        select: {
          danceStyle: { select: { id: true, name: true, slug: true } },
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  return Response.json({
    schools: schools.map(({ danceClasses, ...school }) => ({
      ...school,
      danceStyles: Array.from(
        new Map(
          danceClasses
            .flatMap(({ danceStyle }) => (danceStyle ? [[danceStyle.id, danceStyle] as const] : [])),
        ).values(),
      ),
    })),
  });
}

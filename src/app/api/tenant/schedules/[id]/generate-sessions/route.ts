import { prisma } from '@/lib/db';
import { tenantRoute } from '@/lib/tenant-api';

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  return tenantRoute(async ({ schoolId }) => {
    const { id } = await params;
    const schedule = await prisma.classSchedule.findFirst({
      where: { id, schoolId },
      select: {
        id: true,
        danceClassId: true,
        roomId: true,
        dayOfWeek: true,
        startTime: true,
        endTime: true,
        maxCapacity: true,
      },
    });
    if (!schedule) return Response.json({ error: 'Schedule not found.' }, { status: 404 });

    const now = new Date();
    const [startHour, startMinute] = schedule.startTime.split(':').map(Number);
    const [endHour, endMinute] = schedule.endTime.split(':').map(Number);
    const sessions = [];
    for (let offset = 0; offset < 28; offset += 1) {
      const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset));
      if (day.getUTCDay() !== schedule.dayOfWeek) continue;
      const startsAt = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), startHour, startMinute));
      if (startsAt <= now) continue;
      const endsAt = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), endHour, endMinute));
      sessions.push({
        schoolId,
        danceClassId: schedule.danceClassId,
        scheduleId: schedule.id,
        roomId: schedule.roomId,
        startsAt,
        endsAt,
        capacity: schedule.maxCapacity,
      });
    }

    const result = sessions.length
      ? await prisma.classSession.createMany({ data: sessions, skipDuplicates: true })
      : { count: 0 };
    return Response.json({ created: result.count, considered: sessions.length });
  });
}
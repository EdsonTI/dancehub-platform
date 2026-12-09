import { prisma } from '@/lib/db';
import { invalidBody, readJsonObject, tenantRoute } from '@/lib/tenant-api';

const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export async function GET() {
  return tenantRoute(async ({ schoolId }) => {
    const [schedules, teacherMembers] = await Promise.all([
      prisma.classSchedule.findMany({
        where: { schoolId },
        include: {
          danceClass: { select: { id: true, name: true } },
          room: { select: { id: true, name: true } },
          teacherMember: { include: { user: { select: { id: true, name: true, email: true } } } },
        },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      }),
      prisma.schoolMember.findMany({
        where: { schoolId, role: 'TEACHER', isActive: true },
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: 'asc' },
      }),
    ]);
    return Response.json({ schedules, teacherMembers });
  });
}

export async function POST(request: Request) {
  return tenantRoute(async ({ schoolId }) => {
    const body = await readJsonObject(request);
    if (!body || typeof body.danceClassId !== 'string' ||
      !Number.isInteger(body.dayOfWeek) || (body.dayOfWeek as number) < 0 || (body.dayOfWeek as number) > 6 ||
      typeof body.startTime !== 'string' || !timePattern.test(body.startTime) ||
      typeof body.endTime !== 'string' || !timePattern.test(body.endTime) || body.endTime <= body.startTime ||
      typeof body.durationHours !== 'number' || !Number.isFinite(body.durationHours) || body.durationHours <= 0 || body.durationHours > 24) {
      return invalidBody();
    }
    for (const field of ['maxCapacity', 'maxLeaders', 'maxFollowers'] as const) {
      const value = body[field];
      if (value !== undefined && value !== null &&
        (typeof value !== 'number' || !Number.isInteger(value) || value < 0)) return invalidBody();
    }
    if (body.roomId !== undefined && body.roomId !== null && typeof body.roomId !== 'string') return invalidBody();
    if (body.teacherMemberId !== undefined && body.teacherMemberId !== null && typeof body.teacherMemberId !== 'string') return invalidBody();

    const danceClass = await prisma.danceClass.findFirst({
      where: { id: body.danceClassId, schoolId },
      select: { id: true },
    });
    if (!danceClass) return Response.json({ error: 'Class not found in this school.' }, { status: 400 });
    if (typeof body.roomId === 'string') {
      const room = await prisma.room.findFirst({ where: { id: body.roomId, schoolId }, select: { id: true } });
      if (!room) return Response.json({ error: 'Room not found in this school.' }, { status: 400 });
    }
    if (typeof body.teacherMemberId === 'string') {
      const teacher = await prisma.schoolMember.findFirst({
        where: { id: body.teacherMemberId, schoolId, role: 'TEACHER', isActive: true },
        select: { id: true },
      });
      if (!teacher) return Response.json({ error: 'Active teacher membership not found.' }, { status: 400 });
    }

    const schedule = await prisma.classSchedule.create({
      data: {
        schoolId,
        danceClassId: body.danceClassId,
        roomId: typeof body.roomId === 'string' ? body.roomId : null,
        teacherMemberId: typeof body.teacherMemberId === 'string' ? body.teacherMemberId : null,
        dayOfWeek: body.dayOfWeek as number,
        startTime: body.startTime,
        endTime: body.endTime,
        durationHours: body.durationHours,
        maxCapacity: typeof body.maxCapacity === 'number' ? body.maxCapacity : null,
        maxLeaders: typeof body.maxLeaders === 'number' ? body.maxLeaders : null,
        maxFollowers: typeof body.maxFollowers === 'number' ? body.maxFollowers : null,
      },
    });
    return Response.json({ schedule }, { status: 201 });
  });
}
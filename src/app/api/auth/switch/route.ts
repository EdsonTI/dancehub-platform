import { SchoolRole } from '@/generated/prisma/client';
import { setSessionCookie } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { AuthError, requireAuth } from '@/lib/tenant';

export async function POST(request: Request) {
  let user;
  try {
    user = await requireAuth();
  } catch (error) {
    if (error instanceof AuthError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return Response.json({ error: 'schoolId and role are required.' }, { status: 400 });
  }

  const { schoolId, role } = body as Record<string, unknown>;
  const validRoles = Object.values(SchoolRole) as string[];
  if (
    typeof schoolId !== 'string' ||
    (role !== undefined && (typeof role !== 'string' || !validRoles.includes(role)))
  ) {
    return Response.json({ error: 'Invalid schoolId or role.' }, { status: 400 });
  }

  const memberships = await prisma.schoolMember.findMany({
    where: {
      userId: user.id,
      schoolId,
      ...(typeof role === 'string' ? { role: role as SchoolRole } : {}),
      isActive: true,
    },
    select: { role: true, school: { select: { status: true } } },
  });
  if (memberships.length === 0) {
    return Response.json({ error: 'Active school membership not found.' }, { status: 403 });
  }
  if (memberships.length > 1) {
    return Response.json({ error: 'Choose a role for this school.' }, { status: 400 });
  }
  const membership = memberships[0];
  if (membership.school.status === 'SUSPENDED') {
    return Response.json({ error: 'This school is suspended.' }, { status: 403 });
  }

  await setSessionCookie({
    userId: user.id,
    isSuperAdmin: user.isSuperAdmin,
    activeSchoolId: schoolId,
    activeRole: membership.role,
  });

  return Response.json({ schoolId, role: membership.role });
}
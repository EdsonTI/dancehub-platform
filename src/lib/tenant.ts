import { SchoolRole } from '@/generated/prisma/client';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/db';

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly status: 401 | 403,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) throw new AuthError('Authentication required.', 401);

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, isSuperAdmin: true },
  });
  if (!user) throw new AuthError('Authentication required.', 401);

  return {
    ...user,
    activeSchoolId: session.activeSchoolId,
    activeRole: session.activeRole,
  };
}

export async function requireTenantRole(allowedRoles: SchoolRole[]) {
  const user = await requireAuth();
  if (
    !user.activeSchoolId ||
    !user.activeRole ||
    !allowedRoles.includes(user.activeRole)
  ) {
    throw new AuthError('An active school role is required.', 403);
  }

  const membership = await prisma.schoolMember.findFirst({
    where: {
      userId: user.id,
      schoolId: user.activeSchoolId,
      role: user.activeRole,
      isActive: true,
    },
    select: { role: true, school: { select: { status: true } } },
  });
  if (!membership) throw new AuthError('No active membership for this school.', 403);
  if (membership.school.status === 'SUSPENDED') {
    throw new AuthError('This school is suspended.', 403);
  }

  return { user, schoolId: user.activeSchoolId, role: membership.role };
}

export async function requireSuperAdmin() {
  const user = await requireAuth();
  if (!user.isSuperAdmin) throw new AuthError('SuperAdmin access required.', 403);
  return user;
}
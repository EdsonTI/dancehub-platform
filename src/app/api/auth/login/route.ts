import { setSessionCookie } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { verifyPassword } from '@/lib/password';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return Response.json({ error: 'Email and password are required.' }, { status: 400 });
  }

  const { email, password } = body as Record<string, unknown>;
  if (typeof email !== 'string' || typeof password !== 'string') {
    return Response.json({ error: 'Email and password are required.' }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: {
      id: true,
      email: true,
      passwordHash: true,
      isSuperAdmin: true,
      schoolMembers: {
        where: { isActive: true },
        select: {
          role: true,
          school: { select: { id: true, name: true, slug: true, status: true } },
        },
      },
    },
  });

  if (!user?.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
    return Response.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  await setSessionCookie({ userId: user.id, isSuperAdmin: user.isSuperAdmin });
  return Response.json({
    user: { id: user.id, email: user.email, isSuperAdmin: user.isSuperAdmin },
    schoolMemberships: user.schoolMembers.map(({ role, school }) => ({
      schoolId: school.id,
      schoolName: school.name,
      schoolSlug: school.slug,
      schoolStatus: school.status,
      role,
    })),
  });
}
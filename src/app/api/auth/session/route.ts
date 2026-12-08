import { prisma } from '@/lib/db';
import { AuthError, requireAuth } from '@/lib/tenant';

export async function GET() {
  try {
    const user = await requireAuth();
    const memberships = await prisma.schoolMember.findMany({
      where: { userId: user.id, isActive: true },
      select: {
        role: true,
        school: { select: { id: true, name: true, slug: true, status: true } },
      },
      orderBy: [{ school: { name: 'asc' } }, { role: 'asc' }],
    });

    return Response.json({
      user: { id: user.id, email: user.email, isSuperAdmin: user.isSuperAdmin },
      memberships: memberships.map(({ role, school }) => ({
        schoolId: school.id,
        schoolName: school.name,
        schoolSlug: school.slug,
        schoolStatus: school.status,
        role,
      })),
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
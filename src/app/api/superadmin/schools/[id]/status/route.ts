import { AuthError, requireSuperAdmin } from '@/lib/tenant';
import { prisma } from '@/lib/db';

const allowedStatuses = ['ACTIVE', 'PENDING', 'REJECTED', 'SUSPENDED'] as const;
type ModerationStatus = (typeof allowedStatuses)[number];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isModerationStatus(value: unknown): value is ModerationStatus {
  return typeof value === 'string' && allowedStatuses.some((status) => status === value);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireSuperAdmin();
    const { id } = await params;
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    if (!isRecord(body) || !isModerationStatus(body.status)) {
      return Response.json({ error: 'Invalid school status.' }, { status: 400 });
    }

    const status = body.status;
    const school = await prisma.school.update({
      where: { id },
      data: {
        status,
        ...(status === 'ACTIVE'
          ? { isPublic: true }
          : status === 'REJECTED' || status === 'SUSPENDED'
            ? { isPublic: false }
            : {}),
      },
      select: { id: true, name: true, status: true, isPublic: true },
    });

    return Response.json({ school });
  } catch (error) {
    if (error instanceof AuthError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2025'
    ) {
      return Response.json({ error: 'School not found.' }, { status: 404 });
    }
    return Response.json({ error: 'Unable to update school status.' }, { status: 500 });
  }
}

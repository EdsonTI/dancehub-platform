import { SchoolRole } from '@/generated/prisma/client';
import { prisma } from '@/lib/db';
import { AuthError, requireAuth, requireSuperAdmin } from '@/lib/tenant';

function errorResponse(error: unknown) {
  if (error instanceof AuthError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  return Response.json({ error: 'Unable to process school request.' }, { status: 500 });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function createSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    if (!isRecord(body) || typeof body.name !== 'string' || !body.name.trim()) {
      return Response.json({ error: 'A school name is required.' }, { status: 400 });
    }

    const name = body.name.trim();
    const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : createSlug(name);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return Response.json({ error: 'Invalid school slug.' }, { status: 400 });
    }

    const school = await prisma.school.create({
      data: {
        name,
        slug,
        description: typeof body.description === 'string' ? body.description.trim() : null,
        address: typeof body.address === 'string' ? body.address.trim() : null,
        status: 'PENDING',
        isPublic: false,
        members: {
          create: {
            userId: user.id,
            role: SchoolRole.SCHOOL_ADMIN,
            isActive: true,
          },
        },
      },
      select: { id: true, name: true, slug: true, status: true },
    });

    return Response.json({ school }, { status: 201 });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return Response.json({ error: 'A school with this slug already exists.' }, { status: 409 });
    }
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireSuperAdmin();
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    if (!isRecord(body) || typeof body.schoolId !== 'string') {
      return Response.json({ error: 'A schoolId is required.' }, { status: 400 });
    }

    const school = await prisma.school.update({
      where: { id: body.schoolId, status: 'PENDING' },
      data: { status: 'ACTIVE' },
      select: { id: true, name: true, slug: true, status: true },
    });
    return Response.json({ school });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
      return Response.json({ error: 'School not found.' }, { status: 404 });
    }
    return errorResponse(error);
  }
}
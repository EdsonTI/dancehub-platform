import { SchoolRole } from '@/generated/prisma/client';
import { AuthError, requireTenantRole } from '@/lib/tenant';

type TenantContext = Awaited<ReturnType<typeof requireTenantRole>>;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function readJsonObject(request: Request) {
  try {
    const body: unknown = await request.json();
    return isRecord(body) ? body : null;
  } catch {
    return null;
  }
}

export async function tenantRoute(
  handler: (context: TenantContext) => Promise<Response>,
) {
  try {
    const context = await requireTenantRole([SchoolRole.SCHOOL_ADMIN, SchoolRole.STAFF]);
    return await handler(context);
  } catch (error) {
    if (error instanceof AuthError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    if (isRecord(error) && error.code === 'P2002') {
      return Response.json({ error: 'A record with these values already exists.' }, { status: 409 });
    }
    if (isRecord(error) && error.code === 'P2025') {
      return Response.json({ error: 'Record not found.' }, { status: 404 });
    }
    return Response.json({ error: 'Unable to process tenant request.' }, { status: 500 });
  }
}

export function invalidBody() {
  return Response.json({ error: 'Invalid request body.' }, { status: 400 });
}
import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { SchoolRole } from '@/generated/prisma/client';

const sessionCookieName = 'dancehub_session';
const sessionDurationSeconds = 60 * 60 * 24 * 7;

export interface SessionPayload {
  userId: string;
  isSuperAdmin: boolean;
  activeSchoolId?: string;
  activeRole?: SchoolRole;
}

function getSigningKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('AUTH_SECRET must contain at least 32 characters.');
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(session: SessionPayload): Promise<string> {
  return new SignJWT({
    isSuperAdmin: session.isSuperAdmin,
    ...(session.activeSchoolId ? { activeSchoolId: session.activeSchoolId } : {}),
    ...(session.activeRole ? { activeRole: session.activeRole } : {}),
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(session.userId)
    .setIssuedAt()
    .setExpirationTime(`${sessionDurationSeconds}s`)
    .sign(getSigningKey());
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName)?.value;
  if (!token) return null;

  const key = getSigningKey();
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] });
    const roles = Object.values(SchoolRole) as string[];
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.isSuperAdmin !== 'boolean' ||
      (payload.activeSchoolId !== undefined && typeof payload.activeSchoolId !== 'string') ||
      (payload.activeRole !== undefined && !roles.includes(String(payload.activeRole)))
    ) {
      return null;
    }

    return {
      userId: payload.sub,
      isSuperAdmin: payload.isSuperAdmin,
      ...(typeof payload.activeSchoolId === 'string'
        ? { activeSchoolId: payload.activeSchoolId }
        : {}),
      ...(typeof payload.activeRole === 'string'
        ? { activeRole: payload.activeRole as SchoolRole }
        : {}),
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(session: SessionPayload): Promise<void> {
  const token = await signSession(session);
  const cookieStore = await cookies();
  cookieStore.set(sessionCookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: sessionDurationSeconds,
  });
}
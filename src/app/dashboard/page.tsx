import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { SchoolRole } from '@/generated/prisma/client';
import DashboardClient from '@/app/dashboard/dashboard-client';
import { prisma } from '@/lib/db';
import { AuthError, requireAuth, requireTenantRole } from '@/lib/tenant';

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Cargando panel de escuela...</div>}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  let user;
  try {
    user = await requireAuth();
  } catch (error) {
    if (error instanceof AuthError && error.status === 401) redirect('/login');
    throw error;
  }

  const memberships = await prisma.schoolMember.findMany({
    where: { userId: user.id, isActive: true },
    select: {
      role: true,
      school: { select: { id: true, name: true, slug: true, status: true } },
    },
    orderBy: [{ school: { name: 'asc' } }, { role: 'asc' }],
  });
  const activeMembership = memberships.find(({ role, school }) =>
    school.id === user.activeSchoolId && role === user.activeRole,
  );
  const activeSchool = activeMembership?.school ?? null;
  const activeRole = activeMembership?.role ?? '';

  let tenantContext = null;
  if (
    activeSchool &&
    (activeRole === SchoolRole.SCHOOL_ADMIN || activeRole === SchoolRole.STAFF)
  ) {
    try {
      tenantContext = await requireTenantRole([SchoolRole.SCHOOL_ADMIN, SchoolRole.STAFF]);
    } catch (error) {
      if (error instanceof AuthError && error.status === 401) redirect('/login');
      if (!(error instanceof AuthError)) throw error;
    }
  }

  return (
    <main className="min-h-screen bg-[#f2f1e9] text-[#1d2923]">
      <header className="border-b border-[#dedfd5] bg-[#fbfaf6]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
          <Link className="text-sm font-bold tracking-[0.12em] text-[#183d32]" href="/dashboard">DANCEHUB</Link>
          <nav aria-label="Navegación principal" className="flex items-center gap-2">
            <Link className="rounded-md border border-[#cfd4ca] px-3.5 py-2 text-sm font-medium text-[#405148] transition hover:bg-[#f0f1e9]" href="/explore">Marketplace</Link>
            {user.isSuperAdmin && <Link className="rounded-md bg-[#a94f38] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#913f2d]" href="/superadmin">SuperAdmin</Link>}
          </nav>
        </div>
      </header>

      {activeSchool?.status === 'PENDING' && <p className="border-b border-[#e5d5b9] bg-[#f5e8d1] px-5 py-2 text-center text-xs font-semibold uppercase tracking-wide text-[#76582b]">Escuela pendiente de aprobación</p>}
      <DashboardClient
        activeRole={activeRole}
        activeSchoolId={activeSchool?.id ?? ''}
        memberships={memberships.map(({ role, school }) => ({
          schoolId: school.id,
          schoolName: school.name,
          schoolStatus: school.status,
          role,
        }))}
        needsSchoolSelection={!tenantContext || !activeSchool}
        role={activeRole}
        schoolName={activeSchool?.name ?? ''}
      />
    </main>
  );
}

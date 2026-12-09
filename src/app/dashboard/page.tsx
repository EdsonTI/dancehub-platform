import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SchoolRole } from '@/generated/prisma/client';
import { prisma } from '@/lib/db';
import { AuthError, requireTenantRole } from '@/lib/tenant';

async function getTenantContext() {
  try {
    return await requireTenantRole(Object.values(SchoolRole));
  } catch (error) {
    if (error instanceof AuthError) redirect(error.status === 401 ? '/login' : '/select-school');
    throw error;
  }
}

export default async function DashboardPage() {
  const context = await getTenantContext();
  const school = await prisma.school.findUnique({
    where: { id: context.schoolId },
    select: { name: true, slug: true, status: true },
  });
  if (!school) redirect('/select-school');

  return (
    <main className="min-h-screen bg-[#f2f1e9] text-[#1d2923]">
      <header className="border-b border-[#dedfd5] bg-[#fbfaf6]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
          <Link className="text-sm font-bold tracking-[0.12em] text-[#183d32]" href="/dashboard">DANCEHUB</Link>
          <nav aria-label="Navegación principal" className="flex items-center gap-2">
            <Link className="rounded-md border border-[#cfd4ca] px-3.5 py-2 text-sm font-medium text-[#405148] transition hover:bg-[#f0f1e9]" href="/explore">Marketplace</Link>
            {context.user.isSuperAdmin && <Link className="rounded-md bg-[#a94f38] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#913f2d]" href="/superadmin">SuperAdmin</Link>}
            <Link className="rounded-md border border-[#cfd4ca] px-3.5 py-2 text-sm font-medium text-[#405148] transition hover:bg-[#f0f1e9]" href="/select-school">Cambiar de escuela</Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a2533c]">Panel de escuela</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold tracking-[-0.03em]">{school.name}</h1>
          {school.status === 'PENDING' && <span className="rounded-sm bg-[#f5e8d1] px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-[#76582b]">Pendiente de aprobación</span>}
        </div>
        <p className="mt-2 text-sm text-[#68736b]">/{school.slug}</p>

        <section className="mt-10 grid gap-5 border-y border-[#d9dbd1] py-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#778078]">Escuela activa</p>
            <p className="mt-2 text-base font-medium">{school.name}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#778078]">Rol activo</p>
            <p className="mt-2 text-base font-medium">{context.role.replaceAll('_', ' ')}</p>
          </div>
        </section>

        <p className="mt-8 text-sm leading-6 text-[#68736b]">El contexto de esta sesión se valida en el servidor a partir de tu membresía activa.</p>
      </div>
    </main>
  );
}

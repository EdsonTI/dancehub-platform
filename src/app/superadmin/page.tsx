import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthError, requireSuperAdmin } from '@/lib/tenant';
import { prisma } from '@/lib/db';
import { SchoolActions } from './school-actions';

export default async function SuperAdminPage() {
  try {
    await requireSuperAdmin();
  } catch (error) {
    if (error instanceof AuthError) redirect(error.status === 401 ? '/login' : '/dashboard');
    throw error;
  }

  const schools = await prisma.school.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      city: true,
      status: true,
      isPublic: true,
      createdAt: true,
      _count: { select: { members: true, danceClasses: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <main className="min-h-screen bg-[#f2f1e9] text-[#1d2923]">
      <header className="border-b border-[#dedfd5] bg-[#fbfaf6]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Link className="text-sm font-bold tracking-[0.12em] text-[#183d32]" href="/dashboard">DANCEHUB</Link>
          <Link className="text-sm font-semibold text-[#a94f38] hover:text-[#913f2d]" href="/explore">Marketplace público</Link>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a2533c]">Administración de plataforma</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em]">Moderación de escuelas</h1>
        <p className="mt-2 text-sm text-[#68736b]">Aprueba, revisa o suspende las escuelas registradas en DanceHub.</p>

        <section aria-label="Escuelas registradas" className="mt-8 space-y-4">
          {schools.map((school) => (
            <article className="rounded-lg border border-[#dedfd5] bg-[#fbfaf6] p-5 sm:p-6" key={school.id}>
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-semibold">{school.name}</h2>
                    <span className={`rounded-sm px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${school.status === 'ACTIVE' ? 'bg-[#e2ece4] text-[#315d42]' : school.status === 'PENDING' ? 'bg-[#f5e8d1] text-[#76582b]' : 'bg-[#f6e5e1] text-[#963f2d]'}`}>{school.status}</span>
                    {school.isPublic && <span className="rounded-sm bg-[#e8ede5] px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#315d42]">Pública</span>}
                  </div>
                  <p className="mt-1 text-sm text-[#68736b]">/{school.slug}{school.city ? ` · ${school.city}` : ''}</p>
                  <p className="mt-2 text-xs text-[#778078]">{school._count.members} miembros · {school._count.danceClasses} clases · Registrada el {new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' }).format(school.createdAt)}</p>
                </div>
                <SchoolActions schoolId={school.id} />
              </div>
            </article>
          ))}
          {schools.length === 0 && <p className="rounded-md border border-[#dedfd5] bg-[#fbfaf6] px-5 py-8 text-sm text-[#68736b]">Todavía no hay escuelas registradas.</p>}
        </section>
      </div>
    </main>
  );
}

import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { prisma } from '@/lib/db';

const weekdays = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export default function SchoolProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-center">Cargando escuela...</div>}>
      <SchoolProfileContent params={params} />
    </Suspense>
  );
}

async function SchoolProfileContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const school = await prisma.school.findFirst({
    where: { slug, status: 'ACTIVE', isPublic: true },
    select: {
      name: true,
      description: true,
      address: true,
      city: true,
      logoUrl: true,
      primaryColor: true,
      danceClasses: {
        where: { visibility: 'PUBLIC', isActive: true },
        select: {
          id: true,
          name: true,
          description: true,
          level: true,
          roleMode: true,
          danceStyle: { select: { name: true } },
          schedules: {
            select: { id: true, dayOfWeek: true, startTime: true, endTime: true },
            orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
          },
          sessions: {
            where: { startsAt: { gt: new Date() }, status: { not: 'CANCELLED' } },
            select: { id: true, startsAt: true, endsAt: true },
            orderBy: { startsAt: 'asc' },
          },
        },
        orderBy: { name: 'asc' },
      },
    },
  });

  if (!school) notFound();

  return (
    <main className="min-h-screen bg-[#f2f1e9] text-[#1d2923]">
      <header className="border-b border-[#dedfd5] bg-[#fbfaf6]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
          <Link className="text-sm font-bold tracking-[0.12em] text-[#183d32]" href="/explore">DANCEHUB</Link>
          <Link className="text-sm font-semibold text-[#a94f38] hover:text-[#913f2d]" href="/login">Acceso para escuelas y alumnos</Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <Link className="text-sm font-medium text-[#68736b] hover:text-[#183d32]" href="/explore">← Volver a explorar</Link>
        <section className="mt-6 rounded-lg border border-[#dedfd5] border-l-4 bg-[#fbfaf6] p-6 sm:p-8" style={{ borderLeftColor: school.primaryColor && /^#[\da-f]{6}$/i.test(school.primaryColor) ? school.primaryColor : '#183d32' }}>
          {school.logoUrl && <Image alt={`Logo de ${school.name}`} className="mb-5 h-16 max-w-48 object-contain object-left" height={64} src={school.logoUrl} unoptimized width={192} />}
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a2533c]">Escuela de baile</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">{school.name}</h1>
          <p className="mt-2 text-sm text-[#68736b]">{[school.city, school.address].filter(Boolean).join(' · ') || 'Ubicación por confirmar'}</p>
          {school.description && <p className="mt-5 max-w-3xl whitespace-pre-line text-sm leading-7 text-[#59655d]">{school.description}</p>}
        </section>

        <section className="mt-10">
          <div className="flex items-end justify-between gap-4 border-b border-[#d9dbd1] pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a2533c]">Oferta pública</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">Clases disponibles</h2>
            </div>
            <span className="text-sm text-[#68736b]">{school.danceClasses.length} clases</span>
          </div>
          <div className="mt-5 space-y-4">
            {school.danceClasses.map((danceClass) => (
              <article className="rounded-lg border border-[#dedfd5] bg-[#fbfaf6] p-5 sm:p-6" key={danceClass.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">{danceClass.name}</h3>
                    <p className="mt-1 text-sm text-[#68736b]">Nivel: {danceClass.level ?? 'Por confirmar'} · {danceClass.danceStyle?.name ?? 'Estilo por confirmar'} · Modalidad: {danceClass.roleMode.replaceAll('_', ' ').toLowerCase()}</p>
                  </div>
                </div>
                {danceClass.description && <p className="mt-3 text-sm leading-6 text-[#59655d]">{danceClass.description}</p>}
                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#778078]">Horario semanal</h4>
                    {danceClass.schedules.length ? (
                      <ul className="mt-2 space-y-1.5 text-sm text-[#405148]">
                        {danceClass.schedules.map((schedule) => (
                          <li key={schedule.id}>{weekdays[schedule.dayOfWeek] ?? 'Día por confirmar'} · {schedule.startTime}–{schedule.endTime}</li>
                        ))}
                      </ul>
                    ) : <p className="mt-2 text-sm text-[#778078]">Sin horario semanal publicado.</p>}
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#778078]">Próximas sesiones</h4>
                    {danceClass.sessions.length ? (
                      <ul className="mt-2 space-y-1.5 text-sm text-[#405148]">
                        {danceClass.sessions.map((session) => (
                          <li key={session.id}>{new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' }).format(session.startsAt)}</li>
                        ))}
                      </ul>
                    ) : <p className="mt-2 text-sm text-[#778078]">No hay sesiones próximas publicadas.</p>}
                  </div>
                </div>
              </article>
            ))}
          </div>
          {school.danceClasses.length === 0 && <p className="mt-5 rounded-md border border-[#dedfd5] bg-[#fbfaf6] px-5 py-8 text-sm text-[#68736b]">Esta escuela aún no tiene clases públicas disponibles.</p>}
        </section>
      </div>
    </main>
  );
}

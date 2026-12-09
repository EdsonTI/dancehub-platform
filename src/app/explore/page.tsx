import Image from 'next/image';
import Link from 'next/link';
import { io } from 'next/cache';
import { Suspense } from 'react';
import { prisma } from '@/lib/db';

function getSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string | string[]; city?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-center">Cargando escuelas...</div>}>
      <ExploreContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ExploreContent({
  searchParams,
}: {
  searchParams: Promise<{ search?: string | string[]; city?: string | string[] }>;
}) {
  const filters = await searchParams;
  const search = getSingleParam(filters.search)?.trim() ?? '';
  const city = getSingleParam(filters.city)?.trim() ?? '';
  await io();
  const schools = await prisma.school.findMany({
    where: {
      status: 'ACTIVE',
      isPublic: true,
      ...(city ? { city: { contains: city, mode: 'insensitive' } } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      city: true,
      logoUrl: true,
      primaryColor: true,
      danceClasses: {
        where: { visibility: 'PUBLIC', isActive: true },
        select: { danceStyle: { select: { id: true, name: true } } },
      },
    },
    orderBy: { name: 'asc' },
  });

  return (
    <main className="min-h-screen bg-[#f2f1e9] text-[#1d2923]">
      <header className="border-b border-[#dedfd5] bg-[#fbfaf6]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Link className="text-sm font-bold tracking-[0.12em] text-[#183d32]" href="/explore">DANCEHUB</Link>
          <Link className="rounded-md bg-[#183d32] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#245345]" href="/login">Acceso para escuelas y alumnos</Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a2533c]">Marketplace público</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Encuentra tu próxima escuela de baile</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#68736b]">Explora academias y descubre estilos, espacios y clases cerca de ti.</p>

        <form className="mt-8 grid gap-3 rounded-lg border border-[#dedfd5] bg-[#fbfaf6] p-4 sm:grid-cols-[1fr_1fr_auto]" method="get">
          <label className="sr-only" htmlFor="search">Nombre o descripción</label>
          <input className="h-11 rounded-md border border-[#d6d8ce] bg-white px-3 text-sm outline-none focus:border-[#397360] focus:ring-2 focus:ring-[#397360]/15" defaultValue={search} id="search" name="search" placeholder="Nombre o descripción" />
          <label className="sr-only" htmlFor="city">Ciudad</label>
          <input className="h-11 rounded-md border border-[#d6d8ce] bg-white px-3 text-sm outline-none focus:border-[#397360] focus:ring-2 focus:ring-[#397360]/15" defaultValue={city} id="city" name="city" placeholder="Ciudad" />
          <button className="h-11 rounded-md bg-[#a94f38] px-5 text-sm font-semibold text-white transition hover:bg-[#913f2d]" type="submit">Buscar</button>
        </form>

        <section aria-label="Escuelas de baile" className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {schools.map((school) => {
            const styles = Array.from(new Map(
              school.danceClasses.flatMap(({ danceStyle }) => danceStyle ? [[danceStyle.id, danceStyle] as const] : []),
            ).values());
            const brandColor = school.primaryColor && /^#[\da-f]{6}$/i.test(school.primaryColor)
              ? school.primaryColor
              : '#183d32';

            return (
              <article className="overflow-hidden rounded-lg border border-[#dedfd5] border-t-4 bg-[#fbfaf6] shadow-sm" key={school.id} style={{ borderTopColor: brandColor }}>
                <div className="p-5">
                  {school.logoUrl && <Image alt={`Logo de ${school.name}`} className="mb-4 h-12 max-w-36 object-contain object-left" height={48} src={school.logoUrl} unoptimized width={144} />}
                  <h2 className="text-lg font-semibold">{school.name}</h2>
                  <p className="mt-1 text-sm text-[#68736b]">{school.city ?? 'Ubicación por confirmar'}</p>
                  {school.description && <p className="mt-4 line-clamp-3 text-sm leading-6 text-[#68736b]">{school.description}</p>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {styles.length ? styles.map((style) => (
                      <span className="rounded-full bg-[#e8ede5] px-3 py-1 text-xs font-medium text-[#315d42]" key={style.id}>{style.name}</span>
                    )) : <span className="text-xs text-[#778078]">Estilos por anunciar</span>}
                  </div>
                  <Link className="mt-5 inline-flex text-sm font-semibold text-[#a94f38] hover:text-[#913f2d]" href={`/explore/${school.slug}`}>Ver escuela <span aria-hidden="true" className="ml-1">→</span></Link>
                </div>
              </article>
            );
          })}
        </section>
        {schools.length === 0 && <p className="mt-8 rounded-md border border-[#dedfd5] bg-[#fbfaf6] px-5 py-8 text-sm text-[#68736b]">No encontramos escuelas con esos filtros.</p>}
      </div>
    </main>
  );
}

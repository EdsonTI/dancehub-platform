'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

type Membership = {
  schoolId: string;
  schoolName: string;
  schoolSlug: string;
  schoolStatus: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  role: string;
};

type SessionResponse = {
  user: { id: string; email: string; isSuperAdmin: boolean };
  memberships: Membership[];
};

export default function SelectSchoolPage() {
  const router = useRouter();
  const [session, setSession] = useState<SessionResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [schoolName, setSchoolName] = useState('');
  const [busyMembership, setBusyMembership] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/session', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) {
          router.replace('/login');
          return null;
        }
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? 'No se pudieron cargar tus escuelas.');
        return result as SessionResponse;
      })
      .then((result) => {
        if (result) setSession(result);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Error al cargar la sesión.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [router]);

  async function handleSwitch(schoolId: string, role: string) {
    const key = `${schoolId}:${role}`;
    setBusyMembership(key);
    setError('');
    try {
      const response = await fetch('/api/auth/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schoolId, role }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'No se pudo cambiar de escuela.');
      router.push('/dashboard');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo cambiar de escuela.');
    } finally {
      setBusyMembership('');
    }
  }

  async function handleCreateSchool(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsCreating(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/schools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: schoolName }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'No se pudo registrar la escuela.');

      setSchoolName('');
      setIsCreating(false);
      setNotice(`${result.school.name} se registró y está pendiente de aprobación.`);
      const sessionResponse = await fetch('/api/auth/session', { cache: 'no-store' });
      if (sessionResponse.ok) setSession((await sessionResponse.json()) as SessionResponse);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo registrar la escuela.');
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f2f1e9] text-[#1d2923]">
      <header className="border-b border-[#dedfd5] bg-[#fbfaf6]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
          <a className="text-sm font-bold tracking-[0.12em] text-[#183d32]" href="/login">DANCEHUB</a>
          <span className="max-w-[55%] truncate text-sm text-[#68736b]">{session?.user.email ?? ''}</span>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a2533c]">Contexto de trabajo</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em]">Elige una escuela</h1>
            <p className="mt-2 text-sm text-[#68736b]">Selecciona el espacio y el rol con el que quieres continuar.</p>
          </div>
          <button className="h-10 rounded-md border border-[#a94f38] px-4 text-sm font-semibold text-[#8e402e] transition hover:bg-[#f8e9e3]" onClick={() => setIsCreating(true)} type="button">
            Registrar escuela
          </button>
        </div>

        {error && <p className="mt-6 rounded-md border border-[#e7c5bc] bg-[#fff4f0] px-4 py-3 text-sm text-[#963f2d]" role="alert">{error}</p>}
        {notice && <p className="mt-6 rounded-md border border-[#bfd4c6] bg-[#edf6ef] px-4 py-3 text-sm text-[#315d42]" role="status">{notice}</p>}

        <section aria-label="Escuelas disponibles" className="mt-8 border-y border-[#d9dbd1]">
          {isLoading ? (
            <p className="py-8 text-sm text-[#68736b]">Cargando tus escuelas…</p>
          ) : session?.memberships.length ? (
            session.memberships.map((membership) => {
              const isUnavailable = membership.schoolStatus === 'SUSPENDED' || membership.schoolStatus === 'INACTIVE';
              const key = `${membership.schoolId}:${membership.role}`;
              return (
                <article className="flex flex-col gap-4 border-b border-[#d9dbd1] py-5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between" key={key}>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="truncate text-base font-semibold">{membership.schoolName}</h2>
                      <span className={`rounded-sm px-2 py-1 text-[11px] font-semibold uppercase tracking-wide ${membership.schoolStatus === 'PENDING' ? 'bg-[#f5e8d1] text-[#76582b]' : 'bg-[#e2ece4] text-[#315d42]'}`}>
                        {membership.schoolStatus === 'PENDING' ? 'Pendiente' : membership.schoolStatus === 'ACTIVE' ? 'Activa' : membership.schoolStatus}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[#68736b]">/{membership.schoolSlug} · {membership.role.replaceAll('_', ' ')}</p>
                  </div>
                  <button className="h-10 shrink-0 rounded-md bg-[#183d32] px-4 text-sm font-semibold text-white transition hover:bg-[#245345] disabled:cursor-not-allowed disabled:opacity-45" disabled={isUnavailable || busyMembership !== ''} onClick={() => void handleSwitch(membership.schoolId, membership.role)} type="button">
                    {busyMembership === key ? 'Entrando…' : isUnavailable ? 'No disponible' : 'Entrar'}
                  </button>
                </article>
              );
            })
          ) : (
            <div className="py-8">
              <h2 className="text-base font-semibold">Aún no tienes escuelas</h2>
              <p className="mt-1 text-sm text-[#68736b]">Registra una para empezar a configurar tu espacio.</p>
            </div>
          )}
        </section>
      </div>

      {isCreating && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-[#16231d]/45 p-4" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setIsCreating(false);
        }}>
          <section aria-labelledby="create-school-title" aria-modal="true" className="w-full max-w-md rounded-lg bg-[#fbfaf6] p-6 shadow-xl" role="dialog">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a2533c]">Nueva escuela</p>
                <h2 className="mt-2 text-xl font-semibold" id="create-school-title">Registrar espacio</h2>
              </div>
              <button aria-label="Cerrar" className="rounded px-2 py-1 text-xl leading-none text-[#68736b] hover:bg-[#eeede5]" onClick={() => setIsCreating(false)} type="button">×</button>
            </div>
            <p className="mt-2 text-sm leading-6 text-[#68736b]">La escuela quedará en revisión y aparecerá como pendiente.</p>
            <form className="mt-6 space-y-4" onSubmit={handleCreateSchool}>
              <label className="block space-y-2 text-sm font-medium" htmlFor="school-name">
                <span>Nombre de la escuela</span>
                <input autoFocus className="h-11 w-full rounded-md border border-[#d6d8ce] bg-white px-3 outline-none focus:border-[#397360] focus:ring-2 focus:ring-[#397360]/15" id="school-name" onChange={(event) => setSchoolName(event.target.value)} required value={schoolName} />
              </label>
              {error && <p className="text-sm text-[#963f2d]" role="alert">{error}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <button className="h-10 rounded-md px-4 text-sm font-medium text-[#59655d] hover:bg-[#eeede5]" onClick={() => setIsCreating(false)} type="button">Cancelar</button>
                <button className="h-10 rounded-md bg-[#a94f38] px-4 text-sm font-semibold text-white hover:bg-[#913f2d] disabled:opacity-60" disabled={isCreating} type="submit">
                  {isCreating ? 'Registrando…' : 'Enviar a revisión'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

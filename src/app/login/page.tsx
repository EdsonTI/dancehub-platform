'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();

      if (!response.ok) {
        setError(result.error ?? 'No se pudo iniciar sesión.');
        return;
      }

      router.replace('/select-school');
    } catch {
      setError('No se pudo conectar con DanceHub. Inténtalo de nuevo.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f2f1e9] md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(420px,0.9fr)]">
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#183d32] px-12 py-10 text-[#f7f5ec] md:flex lg:px-20">
        <div className="absolute -right-28 -top-20 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -right-8 -top-2 h-56 w-56 rounded-full border border-white/10" />
        <a className="relative text-lg font-semibold tracking-[0.08em]" href="/login">DANCEHUB</a>
        <div className="relative max-w-xl pb-16">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-[#c5d6b7]">Espacios para bailar</p>
          <h1 className="max-w-lg text-5xl font-semibold leading-[1.08] tracking-[-0.03em] lg:text-6xl">Tu escuela empieza aquí.</h1>
          <div className="mt-12 flex items-center gap-3 text-sm text-[#d3dfd1]">
            <span className="h-px w-12 bg-[#d68b66]" />
            <span>Acceso para escuelas y comunidad</span>
          </div>
        </div>
        <p className="relative text-xs text-[#b8c9bc]">DanceHub Platform · 2026</p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-[420px]">
          <a className="mb-12 inline-block text-sm font-bold tracking-[0.12em] text-[#183d32] md:hidden" href="/login">DANCEHUB</a>
          <p className="mb-3 text-sm font-medium text-[#a2533c]">Bienvenido de nuevo</p>
          <h2 className="text-3xl font-semibold tracking-[-0.03em] text-[#1d2923]">Iniciar sesión</h2>
          <p className="mt-2 text-sm leading-6 text-[#68736b]">Accede a tu espacio de DanceHub.</p>

          <form className="mt-9 space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-[#27362e]" htmlFor="email">Correo electrónico</label>
              <input autoComplete="email" className="h-12 w-full rounded-md border border-[#d6d8ce] bg-white px-3.5 text-sm text-[#1d2923] outline-none transition focus:border-[#397360] focus:ring-2 focus:ring-[#397360]/15" id="email" name="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-[#27362e]" htmlFor="password">Contraseña</label>
              <input autoComplete="current-password" className="h-12 w-full rounded-md border border-[#d6d8ce] bg-white px-3.5 text-sm text-[#1d2923] outline-none transition focus:border-[#397360] focus:ring-2 focus:ring-[#397360]/15" id="password" name="password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
            </div>

            {error && <p className="rounded-md border border-[#e7c5bc] bg-[#fff4f0] px-3.5 py-3 text-sm text-[#963f2d]" role="alert">{error}</p>}

            <button className="flex h-12 w-full items-center justify-center rounded-md bg-[#a94f38] px-4 text-sm font-semibold text-white transition hover:bg-[#913f2d] disabled:cursor-not-allowed disabled:opacity-60" disabled={isSubmitting} type="submit">
              {isSubmitting ? 'Comprobando…' : 'Continuar'}
            </button>
          </form>
          <p className="mt-8 border-t border-[#dedfd5] pt-5 text-xs leading-5 text-[#778078]">¿Aún no tienes escuela? Podrás registrar una después de iniciar sesión.</p>
        </div>
      </section>
    </main>
  );
}

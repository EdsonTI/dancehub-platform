'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

const actions = [
  { status: 'ACTIVE', label: 'Aprobar' },
  { status: 'PENDING', label: 'Poner en revisión' },
  { status: 'REJECTED', label: 'Rechazar' },
  { status: 'SUSPENDED', label: 'Suspender' },
] as const;

type ModerationStatus = (typeof actions)[number]['status'];

export function SchoolActions({ schoolId }: { schoolId: string }) {
  const router = useRouter();
  const [busyStatus, setBusyStatus] = useState<ModerationStatus | null>(null);
  const [error, setError] = useState('');

  async function updateStatus(status: ModerationStatus) {
    setBusyStatus(status);
    setError('');
    try {
      const response = await fetch(`/api/superadmin/schools/${schoolId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'No se pudo actualizar el estado.');
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo actualizar el estado.');
    } finally {
      setBusyStatus(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {actions.map(({ status, label }) => (
          <button className="rounded-md border border-[#cfd4ca] px-3 py-2 text-xs font-semibold text-[#405148] transition hover:bg-[#f0f1e9] disabled:cursor-not-allowed disabled:opacity-50" disabled={busyStatus !== null} key={status} onClick={() => void updateStatus(status)} type="button">
            {busyStatus === status ? 'Guardando…' : label}
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-xs text-[#963f2d]" role="alert">{error}</p>}
    </div>
  );
}

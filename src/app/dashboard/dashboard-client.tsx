'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

type School = {
  name: string;
  slug: string;
  description: string | null;
  city: string | null;
  primaryColor: string | null;
  logoUrl: string | null;
  isPublic: boolean;
  status: string;
};
type Room = { id: string; name: string; capacity: number | null };
type Style = { id: string; name: string };
type DanceClass = {
  id: string;
  name: string;
  description: string | null;
  level: string | null;
  visibility: string;
  roleMode: string;
  maxRoleImbalance: number | null;
  danceStyleId: string | null;
  danceStyle: { id: string; name: string } | null;
};
type TeacherMember = { id: string; user: { name: string | null; email: string } };
type Schedule = {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  durationHours: number;
  maxCapacity: number | null;
  danceClass: { id: string; name: string };
  room: { id: string; name: string } | null;
  teacherMember: { user: { name: string | null; email: string } } | null;
};
type PricingPlan = {
  id: string;
  name: string;
  description: string | null;
  billingType: string;
  billingInterval: string;
  price: number | string;
  includedHours: number | null;
  includedSessions: number | null;
  includedFixedSchedules: number | null;
  validityDays: number | null;
  isActive: boolean;
};
type Student = {
  id: string;
  user: {
    id: string;
    email: string;
    name: string | null;
    studentProfile: { id: string; phone: string | null } | null;
    subscriptions: Array<{
      id: string;
      hoursBalance: number | string;
      sessionsLeft: number;
      fixedSchedulesLeft: number;
      pricingPlan: { name: string; billingType: string };
    }>;
  };
};

type DashboardData = {
  school: School;
  rooms: Room[];
  classes: DanceClass[];
  styles: Style[];
  schedules: Schedule[];
  teacherMembers: TeacherMember[];
  pricingPlans: PricingPlan[];
  students: Student[];
};
type MembershipOption = {
  schoolId: string;
  schoolName: string;
  schoolStatus: string;
  role: string;
};

const sections = [
  { id: 'settings', label: 'Escuela', detail: 'Resumen y ajustes' },
  { id: 'classes', label: 'Catálogo', detail: 'Clases y salas' },
  { id: 'schedules', label: 'Calendario', detail: 'Horarios y sesiones' },
  { id: 'pricing', label: 'Tarifas', detail: 'Planes y bonos' },
  { id: 'students', label: 'Alumnos', detail: 'Matrículas y saldos' },
] as const;
type SectionId = (typeof sections)[number]['id'];

const weekdays = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const inputClass = 'mt-1.5 w-full rounded-md border border-[#d4d8cf] bg-white px-3 py-2.5 text-sm text-[#202b25] outline-none transition focus:border-[#527b68] focus:ring-2 focus:ring-[#527b68]/15';
const labelClass = 'block text-xs font-semibold uppercase tracking-[0.08em] text-[#69756c]';
const buttonClass = 'inline-flex items-center justify-center rounded-md bg-[#234d3d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#183d30] disabled:cursor-not-allowed disabled:opacity-50';
const subtleButtonClass = 'rounded-md border border-[#d1d7cf] px-3 py-2 text-sm font-medium text-[#42544a] transition hover:bg-[#f1f3ed] disabled:opacity-50';

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { 'content-type': 'application/json', ...init?.headers },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof payload.error === 'string' ? payload.error : 'No se pudo completar la operación.');
  }
  return payload as T;
}

async function fetchDashboardData(): Promise<DashboardData> {
  const [schoolResult, roomResult, classResult, styleResult, scheduleResult, pricingResult, studentResult] = await Promise.all([
    api<{ school: School }>('/api/tenant/school'),
    api<{ rooms: Room[] }>('/api/tenant/rooms'),
    api<{ classes: DanceClass[] }>('/api/tenant/classes'),
    api<{ styles: Style[] }>('/api/tenant/styles'),
    api<{ schedules: Schedule[]; teacherMembers: TeacherMember[] }>('/api/tenant/schedules'),
    api<{ pricingPlans: PricingPlan[] }>('/api/tenant/pricing-plans'),
    api<{ students: Student[] }>('/api/tenant/students'),
  ]);
  return {
    school: schoolResult.school,
    rooms: roomResult.rooms,
    classes: classResult.classes,
    styles: styleResult.styles,
    schedules: scheduleResult.schedules,
    teacherMembers: scheduleResult.teacherMembers,
    pricingPlans: pricingResult.pricingPlans,
    students: studentResult.students,
  };
}

function formText(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

function formOptionalText(form: FormData, key: string) {
  return formText(form, key) || null;
}

function formOptionalNumber(form: FormData, key: string) {
  const value = formText(form, key);
  return value === '' ? null : Number(value);
}

export default function DashboardClient({
  schoolName,
  role,
  needsSchoolSelection,
  activeSchoolId,
  activeRole,
  memberships,
}: {
  schoolName: string;
  role: string;
  needsSchoolSelection: boolean;
  activeSchoolId: string;
  activeRole: string;
  memberships: MembershipOption[];
}) {
  const router = useRouter();
  const [section, setSection] = useState<SectionId>('settings');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [editingClass, setEditingClass] = useState<DanceClass | null>(null);
  const [switching, setSwitching] = useState(false);

  async function reload() {
    try {
      setData(await fetchDashboardData());
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudieron cargar los datos.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (needsSchoolSelection) return;
    let active = true;
    void fetchDashboardData()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : 'No se pudieron cargar los datos.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [needsSchoolSelection]);

  async function runAction(action: () => Promise<void>, successMessage: string) {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await action();
      await reload();
      setNotice(successMessage);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo completar la operación.');
    } finally {
      setSaving(false);
    }
  }

  function panelTitle() {
    return sections.find((item) => item.id === section);
  }

  async function switchContext(value: string) {
    const membership = memberships.find(({ schoolId, role: membershipRole }) =>
      `${schoolId}:${membershipRole}` === value,
    );
    if (!membership || membership.schoolStatus === 'SUSPENDED' || membership.schoolStatus === 'INACTIVE') return;

    setSwitching(true);
    setError('');
    try {
      const response = await fetch('/api/auth/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schoolId: membership.schoolId, role: membership.role }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'No se pudo cambiar de escuela o rol.');
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo cambiar de escuela o rol.');
    } finally {
      setSwitching(false);
    }
  }

  const activeMembershipValue = activeSchoolId && activeRole
    ? `${activeSchoolId}:${activeRole}`
    : '';
  const topBar = (
    <header className="mb-7 flex flex-col gap-4 border-b border-[#d8ddd5] pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-wrap items-center gap-2.5">
        <span className="max-w-full truncate text-base font-semibold text-[#202b25]">
          {schoolName || 'Sin escuela activa'}
        </span>
        <span className="rounded-sm bg-[#e6eee8] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#315d42]">
          {activeRole || 'Sin rol activo'}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        {memberships.length > 1 && (
          <label className="sr-only" htmlFor="active-school-role">Cambiar escuela o rol</label>
        )}
        {memberships.length > 1 && (
          <select
            aria-label="Cambiar escuela o rol"
            className="h-10 max-w-full rounded-md border border-[#d1d7cf] bg-white px-3 text-sm text-[#42544a] outline-none focus:border-[#527b68] focus:ring-2 focus:ring-[#527b68]/15"
            disabled={switching}
            id="active-school-role"
            onChange={(event) => void switchContext(event.target.value)}
            value={activeMembershipValue}
          >
            {memberships.map((membership) => (
              <option
                disabled={membership.schoolStatus === 'SUSPENDED' || membership.schoolStatus === 'INACTIVE'}
                key={`${membership.schoolId}:${membership.role}`}
                value={`${membership.schoolId}:${membership.role}`}
              >
                {membership.schoolName} · {membership.role}
              </option>
            ))}
          </select>
        )}
        <Link className="inline-flex h-10 items-center justify-center rounded-md border border-[#cfd4ca] px-3.5 text-sm font-medium text-[#405148] transition hover:bg-[#f0f1e9]" href="/select-school">
          Cambiar escuela / rol
        </Link>
      </div>
    </header>
  );

  if (needsSchoolSelection) {
    return (
      <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        {topBar}
        {error && <p className="mb-5 rounded-md border border-[#e5b9aa] bg-[#fff4ef] px-4 py-3 text-sm text-[#8e3f2d]" role="alert">{error}</p>}
        <section aria-labelledby="school-context-title" className="border-y border-[#d8ddd5] bg-[#fbfaf6] px-5 py-8 sm:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a2533c]">Contexto de trabajo</p>
          <h1 className="mt-3 text-2xl font-semibold text-[#202b25]" id="school-context-title">Activa una escuela para abrir el panel</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#68736b]">
            Selecciona una escuela en la que tengas el rol de administrador o personal. Si ya tienes una membresía, podrás activarla en el siguiente paso.
          </p>
          <Link className="mt-6 inline-flex min-h-11 items-center justify-center rounded-md bg-[#234d3d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#183d30]" href="/select-school">
            Activar escuela
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:py-12">
      {topBar}
      <div className="grid gap-8 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-12">
      <aside className="lg:sticky lg:top-8 lg:self-start">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#a2533c]">Equipo de escuela</p>
        <h1 className="mt-2 text-xl font-semibold text-[#202b25]">{schoolName}</h1>
        <p className="mt-1 text-xs text-[#758078]">Rol: {role.replaceAll('_', ' ').toLowerCase()}</p>
        <nav aria-label="Secciones del panel" className="mt-7 flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">
          {sections.map((item, index) => (
            <button
              aria-current={section === item.id ? 'page' : undefined}
              className={`min-w-max rounded-md border px-3.5 py-3 text-left transition lg:w-full ${section === item.id ? 'border-[#234d3d] bg-[#234d3d] text-white' : 'border-transparent text-[#536158] hover:border-[#d8ddd5] hover:bg-white'}`}
              key={item.id}
              onClick={() => { setSection(item.id); setNotice(''); }}
              type="button"
            >
              <span className="mr-2 text-[10px] font-bold opacity-60">0{index + 1}</span>
              <span className="text-sm font-semibold">{item.label}</span>
              <span className={`mt-1 hidden pl-7 text-xs lg:block ${section === item.id ? 'text-white/70' : 'text-[#879188]'}`}>{item.detail}</span>
            </button>
          ))}
        </nav>
      </aside>

      <section className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#d8ddd5] pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a2533c]">Gestión interna</p>
            <h2 className="mt-2 text-2xl font-semibold text-[#202b25]">{panelTitle()?.detail}</h2>
          </div>
          <button className={subtleButtonClass} disabled={loading || saving} onClick={() => void reload()} type="button">Actualizar datos</button>
        </div>

        {error && <p className="mt-5 rounded-md border border-[#e5b9aa] bg-[#fff4ef] px-4 py-3 text-sm text-[#8e3f2d]" role="alert">{error}</p>}
        {notice && <p className="mt-5 rounded-md border border-[#b8d2c2] bg-[#eff8f1] px-4 py-3 text-sm text-[#315d42]" role="status">{notice}</p>}
        {loading && !data ? <p className="py-10 text-sm text-[#758078]">Cargando datos de la escuela…</p> : null}

        {data && section === 'settings' && (
          <div className="mt-7 grid gap-8 xl:grid-cols-[minmax(0,1fr)_250px]">
            <form key={JSON.stringify(data.school)} className="space-y-5" onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const isPublic = form.get('isPublic') === 'on';
              void runAction(async () => {
                const result = await api<{ school: School }>('/api/tenant/school', {
                  method: 'PATCH',
                  body: JSON.stringify({
                    name: formText(form, 'name'),
                    description: formOptionalText(form, 'description'),
                    city: formOptionalText(form, 'city'),
                    primaryColor: formOptionalText(form, 'primaryColor'),
                    logoUrl: formOptionalText(form, 'logoUrl'),
                    isPublic,
                  }),
                });
                setData((current) => current ? { ...current, school: result.school } : current);
              }, 'Ajustes de escuela guardados.');
            }}>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className={labelClass}>Nombre de la escuela<input className={inputClass} defaultValue={data.school.name} name="name" required /></label>
                <label className={labelClass}>Ciudad<input className={inputClass} defaultValue={data.school.city ?? ''} name="city" /></label>
              </div>
              <label className={labelClass}>Descripción<textarea className={`${inputClass} min-h-28 resize-y`} defaultValue={data.school.description ?? ''} name="description" /></label>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className={labelClass}>Color principal<input className={inputClass} defaultValue={data.school.primaryColor ?? ''} name="primaryColor" placeholder="#234D3D" /></label>
                <label className={labelClass}>URL del logo<input className={inputClass} defaultValue={data.school.logoUrl ?? ''} name="logoUrl" type="url" /></label>
              </div>
              <label className="flex items-center gap-3 border-y border-[#e1e4dd] py-4 text-sm text-[#425148]">
                <input className="size-4 accent-[#234d3d]" defaultChecked={data.school.isPublic} disabled={data.school.status !== 'ACTIVE'} name="isPublic" type="checkbox" />
                Visible en el marketplace
              </label>
              <button className={buttonClass} disabled={saving} type="submit">Guardar ajustes</button>
            </form>
            <div className="border-l border-[#d8ddd5] pl-5">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#758078]">Estado de escuela</p>
              <p className="mt-2 text-sm font-semibold">{data.school.status}</p>
              <p className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-[#758078]">Dirección pública</p>
              <p className="mt-2 break-all text-sm text-[#536158]">/{data.school.slug}</p>
              <div className="mt-6 h-10 rounded-sm border border-[#d8ddd5]" style={{ backgroundColor: data.school.primaryColor && /^#[\da-f]{6}$/i.test(data.school.primaryColor) ? data.school.primaryColor : '#234d3d' }} />
            </div>
          </div>
        )}

        {data && section === 'classes' && (
          <div className="mt-7 space-y-10">
            <div>
              <div className="mb-4 flex items-center justify-between gap-4">
                <h3 className="text-base font-semibold">Salas</h3>
                {editingRoom && <button className={subtleButtonClass} onClick={() => setEditingRoom(null)} type="button">Cancelar edición</button>}
              </div>
              <form key={editingRoom?.id ?? 'new-room'} className="grid gap-4 border-y border-[#e1e4dd] py-4 sm:grid-cols-[1fr_180px_auto] sm:items-end" onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                const body = { name: formText(form, 'name'), capacity: formOptionalNumber(form, 'capacity') };
                void runAction(async () => {
                  await api(editingRoom ? `/api/tenant/rooms/${editingRoom.id}` : '/api/tenant/rooms', {
                    method: editingRoom ? 'PATCH' : 'POST', body: JSON.stringify(body),
                  });
                  setEditingRoom(null);
                }, editingRoom ? 'Sala actualizada.' : 'Sala creada.');
              }}>
                <label className={labelClass}>Nombre<input className={inputClass} defaultValue={editingRoom?.name ?? ''} name="name" required /></label>
                <label className={labelClass}>Aforo<input className={inputClass} defaultValue={editingRoom?.capacity ?? ''} min="1" name="capacity" type="number" /></label>
                <button className={buttonClass} disabled={saving} type="submit">{editingRoom ? 'Guardar sala' : 'Añadir sala'}</button>
              </form>
              <div className="divide-y divide-[#e7e9e3]">
                {data.rooms.map((room) => <div className="flex flex-wrap items-center justify-between gap-3 py-3" key={room.id}>
                  <p className="text-sm font-medium">{room.name}<span className="ml-2 text-xs font-normal text-[#758078]">{room.capacity ? `${room.capacity} plazas` : 'Aforo sin definir'}</span></p>
                  <div className="flex gap-2">
                    <button className={subtleButtonClass} onClick={() => setEditingRoom(room)} type="button">Editar</button>
                    <button className={subtleButtonClass} disabled={saving} onClick={() => void runAction(async () => { await api(`/api/tenant/rooms/${room.id}`, { method: 'DELETE' }); }, 'Sala eliminada.')} type="button">Eliminar</button>
                  </div>
                </div>)}
                {!data.rooms.length && <p className="py-4 text-sm text-[#758078]">Aún no hay salas registradas.</p>}
              </div>
            </div>

            <div>
              <div className="mb-4 flex items-center justify-between gap-4">
                <h3 className="text-base font-semibold">Clases</h3>
                {editingClass && <button className={subtleButtonClass} onClick={() => setEditingClass(null)} type="button">Cancelar edición</button>}
              </div>
              <form key={editingClass?.id ?? 'new-class'} className="grid gap-4 border-y border-[#e1e4dd] py-4 sm:grid-cols-2" onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                const body = {
                  name: formText(form, 'name'), description: formOptionalText(form, 'description'),
                  styleId: formOptionalText(form, 'styleId'), level: formOptionalText(form, 'level'),
                  visibility: formText(form, 'visibility'), roleMode: formText(form, 'roleMode'),
                  maxRoleImbalance: formOptionalNumber(form, 'maxRoleImbalance'),
                };
                void runAction(async () => {
                  await api(editingClass ? `/api/tenant/classes/${editingClass.id}` : '/api/tenant/classes', {
                    method: editingClass ? 'PATCH' : 'POST', body: JSON.stringify(body),
                  });
                  setEditingClass(null);
                }, editingClass ? 'Clase actualizada.' : 'Clase creada.');
              }}>
                <label className={labelClass}>Nombre<input className={inputClass} defaultValue={editingClass?.name ?? ''} name="name" required /></label>
                <label className={labelClass}>Estilo<select className={inputClass} defaultValue={editingClass?.danceStyleId ?? ''} name="styleId"><option value="">Sin estilo</option>{data.styles.map((style) => <option key={style.id} value={style.id}>{style.name}</option>)}</select></label>
                <label className={labelClass}>Nivel<input className={inputClass} defaultValue={editingClass?.level ?? ''} name="level" placeholder="Inicial, intermedio…" /></label>
                <label className={labelClass}>Visibilidad<select className={inputClass} defaultValue={editingClass?.visibility ?? 'PUBLIC'} name="visibility"><option value="PUBLIC">Pública</option><option value="INTERNAL">Interna</option><option value="HIDDEN">Oculta</option></select></label>
                <label className={labelClass}>Modalidad de pareja<select className={inputClass} defaultValue={editingClass?.roleMode ?? 'SOLO_ONLY'} name="roleMode"><option value="SOLO_ONLY">Solo</option><option value="PARTNER_OPTIONAL">Pareja opcional</option><option value="PARTNER_BALANCED">Pareja equilibrada</option></select></label>
                <label className={labelClass}>Desequilibrio máximo<input className={inputClass} defaultValue={editingClass?.maxRoleImbalance ?? ''} min="0" name="maxRoleImbalance" type="number" /></label>
                <label className={`${labelClass} sm:col-span-2`}>Descripción<textarea className={`${inputClass} min-h-20`} defaultValue={editingClass?.description ?? ''} name="description" /></label>
                <div className="sm:col-span-2"><button className={buttonClass} disabled={saving} type="submit">{editingClass ? 'Guardar clase' : 'Añadir clase'}</button></div>
              </form>
              <div className="divide-y divide-[#e7e9e3]">
                {data.classes.map((danceClass) => <div className="flex flex-wrap items-center justify-between gap-3 py-3" key={danceClass.id}>
                  <p className="text-sm font-medium">{danceClass.name}<span className="ml-2 text-xs font-normal text-[#758078]">{danceClass.danceStyle?.name ?? 'Sin estilo'} · {danceClass.level ?? 'Nivel sin definir'} · {danceClass.visibility}</span></p>
                  <div className="flex gap-2">
                    <button className={subtleButtonClass} onClick={() => setEditingClass(danceClass)} type="button">Editar</button>
                    <button className={subtleButtonClass} disabled={saving} onClick={() => void runAction(async () => { await api(`/api/tenant/classes/${danceClass.id}`, { method: 'DELETE' }); }, 'Clase eliminada.')} type="button">Eliminar</button>
                  </div>
                </div>)}
                {!data.classes.length && <p className="py-4 text-sm text-[#758078]">Aún no hay clases registradas.</p>}
              </div>
            </div>
          </div>
        )}

        {data && section === 'schedules' && (
          <div className="mt-7">
            <h3 className="text-base font-semibold">Nuevo horario semanal</h3>
            <form className="mt-4 grid gap-4 border-y border-[#e1e4dd] py-5 sm:grid-cols-2 xl:grid-cols-3" onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const body = {
                danceClassId: formText(form, 'danceClassId'), roomId: formOptionalText(form, 'roomId'),
                teacherMemberId: formOptionalText(form, 'teacherMemberId'), dayOfWeek: Number(formText(form, 'dayOfWeek')),
                startTime: formText(form, 'startTime'), endTime: formText(form, 'endTime'),
                durationHours: Number(formText(form, 'durationHours')), maxCapacity: formOptionalNumber(form, 'maxCapacity'),
                maxLeaders: formOptionalNumber(form, 'maxLeaders'), maxFollowers: formOptionalNumber(form, 'maxFollowers'),
              };
              void runAction(async () => { await api('/api/tenant/schedules', { method: 'POST', body: JSON.stringify(body) }); }, 'Horario creado.');
            }}>
              <label className={labelClass}>Clase<select className={inputClass} name="danceClassId" required><option value="">Seleccionar clase</option>{data.classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
              <label className={labelClass}>Sala<select className={inputClass} name="roomId"><option value="">Sin asignar</option>{data.rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}</select></label>
              <label className={labelClass}>Instructor<select className={inputClass} name="teacherMemberId"><option value="">Sin asignar</option>{data.teacherMembers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.user.name || teacher.user.email}</option>)}</select></label>
              <label className={labelClass}>Día<select className={inputClass} defaultValue="1" name="dayOfWeek">{weekdays.map((day, index) => <option key={day} value={index}>{day}</option>)}</select></label>
              <div className="grid grid-cols-2 gap-3">
                <label className={labelClass}>Inicio<input className={inputClass} defaultValue="18:00" name="startTime" required type="time" /></label>
                <label className={labelClass}>Fin<input className={inputClass} defaultValue="19:00" name="endTime" required type="time" /></label>
              </div>
              <label className={labelClass}>Duración (horas)<input className={inputClass} defaultValue="1" min="0.25" name="durationHours" required step="0.25" type="number" /></label>
              <label className={labelClass}>Aforo<input className={inputClass} min="0" name="maxCapacity" type="number" /></label>
              <label className={labelClass}>Máx. líderes<input className={inputClass} min="0" name="maxLeaders" type="number" /></label>
              <label className={labelClass}>Máx. followers<input className={inputClass} min="0" name="maxFollowers" type="number" /></label>
              <div className="xl:col-span-3"><button className={buttonClass} disabled={saving || !data.classes.length} type="submit">Crear horario</button></div>
            </form>
            <div className="mt-8">
              <h3 className="text-base font-semibold">Horarios activos</h3>
              <div className="mt-3 divide-y divide-[#e7e9e3] border-y border-[#e1e4dd]">
                {data.schedules.map((schedule) => <div className="flex flex-wrap items-center justify-between gap-4 py-4" key={schedule.id}>
                  <div>
                    <p className="text-sm font-semibold">{schedule.danceClass.name}<span className="ml-2 font-normal text-[#69756c]">{weekdays[schedule.dayOfWeek]} · {schedule.startTime}–{schedule.endTime}</span></p>
                    <p className="mt-1 text-xs text-[#758078]">{schedule.room?.name ?? 'Sin sala'} · {schedule.teacherMember?.user.name || schedule.teacherMember?.user.email || 'Sin instructor'} · {schedule.maxCapacity ?? 'Aforo libre'}</p>
                  </div>
                  <div className="flex gap-2">
                    <button className={subtleButtonClass} disabled={saving} onClick={() => void runAction(async () => {
                      await api<{ created: number }>(`/api/tenant/schedules/${schedule.id}/generate-sessions`, { method: 'POST' });
                    }, 'Generación completada. Las sesiones existentes se conservaron.')} type="button">Generar 4 semanas</button>
                    <button className={subtleButtonClass} disabled={saving} onClick={() => void runAction(async () => { await api(`/api/tenant/schedules/${schedule.id}`, { method: 'DELETE' }); }, 'Horario eliminado.')} type="button">Eliminar</button>
                  </div>
                </div>)}
                {!data.schedules.length && <p className="py-4 text-sm text-[#758078]">Aún no hay horarios semanales.</p>}
              </div>
            </div>
          </div>
        )}

        {data && section === 'pricing' && (
          <div className="mt-7">
            <h3 className="text-base font-semibold">Crear tarifa o bono</h3>
            <form className="mt-4 grid gap-4 border-y border-[#e1e4dd] py-5 sm:grid-cols-2 xl:grid-cols-3" onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const body = {
                name: formText(form, 'name'), description: formOptionalText(form, 'description'),
                price: Number(formText(form, 'price')), billingType: formText(form, 'billingType'),
                billingInterval: formText(form, 'billingInterval'), includedHours: formOptionalNumber(form, 'includedHours'),
                includedSessions: formOptionalNumber(form, 'includedSessions'),
                includedFixedSchedules: formOptionalNumber(form, 'includedFixedSchedules'),
                validityDays: formOptionalNumber(form, 'validityDays'),
              };
              void runAction(async () => { await api('/api/tenant/pricing-plans', { method: 'POST', body: JSON.stringify(body) }); }, 'Tarifa creada.');
            }}>
              <label className={labelClass}>Nombre<input className={inputClass} name="name" required /></label>
              <label className={labelClass}>Precio (€)<input className={inputClass} min="0" name="price" required step="0.01" type="number" /></label>
              <label className={labelClass}>Tipo<select className={inputClass} name="billingType"><option value="INCLUDED_HOURS">Bono por horas</option><option value="INCLUDED_SESSIONS">Bono por sesiones</option><option value="FIXED_SCHEDULE">Horario fijo</option><option value="FLAT_FEE">Tarifa plana</option></select></label>
              <label className={labelClass}>Periodicidad<select className={inputClass} name="billingInterval"><option value="ONE_TIME">Pago único</option><option value="WEEKLY">Semanal</option><option value="MONTHLY">Mensual</option><option value="YEARLY">Anual</option></select></label>
              <label className={labelClass}>Horas incluidas<input className={inputClass} min="0" name="includedHours" type="number" /></label>
              <label className={labelClass}>Sesiones incluidas<input className={inputClass} min="0" name="includedSessions" type="number" /></label>
              <label className={labelClass}>Horarios fijos incluidos<input className={inputClass} min="0" name="includedFixedSchedules" type="number" /></label>
              <label className={labelClass}>Vigencia (días)<input className={inputClass} min="0" name="validityDays" type="number" /></label>
              <label className={`${labelClass} sm:col-span-2 xl:col-span-3`}>Descripción<input className={inputClass} name="description" /></label>
              <div className="sm:col-span-2 xl:col-span-3"><button className={buttonClass} disabled={saving} type="submit">Crear tarifa</button></div>
            </form>
            <div className="mt-7 divide-y divide-[#e7e9e3] border-y border-[#e1e4dd]">
              {data.pricingPlans.map((plan) => <div className="flex flex-wrap items-center justify-between gap-4 py-4" key={plan.id}>
                <div>
                  <p className="text-sm font-semibold">{plan.name}<span className="ml-2 font-normal text-[#69756c]">€{Number(plan.price).toFixed(2)} · {plan.billingInterval.toLowerCase()}</span></p>
                  <p className="mt-1 text-xs text-[#758078]">{plan.billingType.replaceAll('_', ' ').toLowerCase()} · {plan.includedHours ?? 0} h · {plan.includedSessions ?? 0} sesiones · {plan.includedFixedSchedules ?? 0} horarios fijos</p>
                </div>
                <button className={subtleButtonClass} disabled={saving} onClick={() => void runAction(async () => {
                  await api(`/api/tenant/pricing-plans/${plan.id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !plan.isActive }) });
                }, plan.isActive ? 'Tarifa desactivada.' : 'Tarifa activada.')}>{plan.isActive ? 'Desactivar' : 'Activar'}</button>
              </div>)}
              {!data.pricingPlans.length && <p className="py-4 text-sm text-[#758078]">Aún no hay tarifas configuradas.</p>}
            </div>
          </div>
        )}

        {data && section === 'students' && (
          <div className="mt-7">
            <h3 className="text-base font-semibold">Alta manual de alumno</h3>
            <form className="mt-4 grid gap-4 border-y border-[#e1e4dd] py-5 sm:grid-cols-3" onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const body = {
                email: formText(form, 'email'), name: formOptionalText(form, 'name'),
                pricingPlanId: formOptionalText(form, 'pricingPlanId'),
              };
              void runAction(async () => { await api('/api/tenant/students', { method: 'POST', body: JSON.stringify(body) }); }, 'Alumno registrado.');
            }}>
              <label className={labelClass}>Nombre<input className={inputClass} name="name" /></label>
              <label className={labelClass}>Correo electrónico<input className={inputClass} name="email" required type="email" /></label>
              <label className={labelClass}>Plan inicial<select className={inputClass} name="pricingPlanId"><option value="">Sin plan</option>{data.pricingPlans.filter((plan) => plan.isActive).map((plan) => <option key={plan.id} value={plan.id}>{plan.name} · €{Number(plan.price).toFixed(2)}</option>)}</select></label>
              <div className="sm:col-span-3"><button className={buttonClass} disabled={saving} type="submit">Dar de alta</button></div>
            </form>
            <div className="mt-7 flex items-end justify-between gap-4 border-b border-[#d8ddd5] pb-3">
              <h3 className="text-base font-semibold">Alumnos activos</h3>
              <span className="text-xs text-[#758078]">{data.students.length} en la escuela</span>
            </div>
            <div className="divide-y divide-[#e7e9e3]">
              {data.students.map((student) => <article className="py-4" key={student.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold">{student.user.name || 'Alumno sin nombre'}</p>
                    <p className="mt-1 text-xs text-[#758078]">{student.user.email}</p>
                  </div>
                  <div className="text-right text-xs text-[#536158]">
                    {student.user.subscriptions.length ? student.user.subscriptions.map((subscription) => <p key={subscription.id}>
                      {subscription.pricingPlan.name}: {subscription.hoursBalance} h · {subscription.sessionsLeft} sesiones · {subscription.fixedSchedulesLeft} horarios
                    </p>) : <p>Sin suscripción activa</p>}
                  </div>
                </div>
              </article>)}
              {!data.students.length && <p className="py-5 text-sm text-[#758078]">Todavía no hay alumnos en esta escuela.</p>}
            </div>
          </div>
        )}
      </section>
      </div>
    </div>
  );
}
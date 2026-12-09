const roleModes = ['SOLO_ONLY', 'PARTNER_OPTIONAL', 'PARTNER_BALANCED'] as const;
const visibilities = ['PUBLIC', 'INTERNAL', 'HIDDEN'] as const;

export function parseClassUpdate(body: Record<string, unknown>, partial = true) {
  const data: {
    name?: string;
    description?: string | null;
    level?: string | null;
    visibility?: (typeof visibilities)[number];
    roleMode?: (typeof roleModes)[number];
    maxRoleImbalance?: number | null;
    danceStyleId?: string | null;
  } = {};
  if ('name' in body) {
    if (typeof body.name !== 'string' || !body.name.trim()) return null;
    data.name = body.name.trim();
  } else if (!partial) return null;
  for (const field of ['description', 'level'] as const) {
    if (field in body) {
      const value = body[field];
      if (value !== null && typeof value !== 'string') return null;
      data[field] = typeof value === 'string' ? value.trim() || null : null;
    }
  }
  if ('styleId' in body) {
    if (body.styleId !== null && typeof body.styleId !== 'string') return null;
    data.danceStyleId = body.styleId as string | null;
  }
  if ('visibility' in body) {
    if (typeof body.visibility !== 'string' || !visibilities.includes(body.visibility as (typeof visibilities)[number])) return null;
    data.visibility = body.visibility as (typeof visibilities)[number];
  }
  if ('roleMode' in body) {
    if (typeof body.roleMode !== 'string' || !roleModes.includes(body.roleMode as (typeof roleModes)[number])) return null;
    data.roleMode = body.roleMode as (typeof roleModes)[number];
  }
  if ('maxRoleImbalance' in body) {
    if (body.maxRoleImbalance !== null &&
      (typeof body.maxRoleImbalance !== 'number' || !Number.isInteger(body.maxRoleImbalance) || body.maxRoleImbalance < 0)) return null;
    data.maxRoleImbalance = body.maxRoleImbalance as number | null;
  }
  return data;
}
import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from './supabase';
import {
  formatCreatedAtFromISO,
  minutesToSlotLabel,
  normalizeSlotKey,
  slotToMinutes,
} from './timezone';
import {
  AdminAppointmentRow,
  AdminPropertyRequestRow,
  AgentScheduleRow,
  BlockedSlotRow,
  BuyerRequest,
  Property,
  PropertyCategory,
  TransactionType,
} from '../types';

export interface UnavailableSlotsResult {
  unavailableSlotKeys: Set<string>;
  isFullDay: boolean;
}

export interface AgentScheduleConfig {
  activeWeekdays: Set<number>; // 0=Dom..6=Sáb
  rowsByWeekday: Map<number, AgentScheduleRow>;
  hasRemoteConfig: boolean;
}

export const DEFAULT_SCHEDULE_ROWS: AgentScheduleRow[] = [
  { day_of_week: 1, start_time: '09:00', end_time: '16:30', slot_interval_minutes: 90, is_active: true },
  { day_of_week: 2, start_time: '09:00', end_time: '16:30', slot_interval_minutes: 90, is_active: true },
  { day_of_week: 3, start_time: '09:00', end_time: '16:30', slot_interval_minutes: 90, is_active: true },
  { day_of_week: 4, start_time: '09:00', end_time: '16:30', slot_interval_minutes: 90, is_active: true },
  { day_of_week: 5, start_time: '09:00', end_time: '16:30', slot_interval_minutes: 90, is_active: true },
  { day_of_week: 6, start_time: '09:00', end_time: '13:30', slot_interval_minutes: 90, is_active: true },
  { day_of_week: 0, start_time: '09:00', end_time: '12:00', slot_interval_minutes: 90, is_active: false },
];

export const DEFAULT_ACTIVE_WEEKDAYS = new Set<number>([1, 2, 3, 4, 5, 6]);

export const DEFAULT_SCHEDULE_MAP = new Map<number, AgentScheduleRow>(
  DEFAULT_SCHEDULE_ROWS.map((row) => [row.day_of_week, row])
);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

const PROPERTY_TYPE_TO_CATEGORY: Record<string, PropertyCategory> = {
  casa: 'Casa',
  apartamento: 'Apartamento',
  terreno: 'Terreno',
  local: 'Local',
  oficina: 'Oficina',
  bodega: 'Bodega',
};

export function categoryToDbType(
  category: PropertyCategory
): 'casa' | 'apartamento' | 'terreno' | 'local' | 'oficina' | 'bodega' {
  return category.toLowerCase() as
    | 'casa'
    | 'apartamento'
    | 'terreno'
    | 'local'
    | 'oficina'
    | 'bodega';
}

export function operationToDb(operation: TransactionType): 'venta' | 'alquiler' {
  return operation === 'Alquiler' ? 'alquiler' : 'venta';
}

export function slugifyText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/**
 * Generates human-readable slot labels (e.g. "09:00 AM") for a given weekday schedule row.
 */
export function generateSlotsForSchedule(row?: AgentScheduleRow | null): string[] {
  if (!row || !row.is_active) return [];
  const startMin = slotToMinutes(row.start_time);
  const endMin = slotToMinutes(row.end_time);
  const interval = Math.max(15, Number(row.slot_interval_minutes) || 90);
  if (startMin < 0 || endMin < startMin) return [];

  const slots: string[] = [];
  for (let current = startMin; current <= endMin; current += interval) {
    slots.push(minutesToSlotLabel(current));
    if (slots.length >= 24) break;
  }
  return slots;
}

interface DbPropertyRow {
  id: string;
  code: string;
  slug: string;
  title: string;
  city: string;
  zone: string;
  property_type: string;
  operation: string;
  price_usd: number | null;
  price_hnl: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  area_m2: number | null;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
}

function isSafeImageUrl(url?: string | null): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function mapDbPropertyToApp(row: DbPropertyRow): Property {
  const category = PROPERTY_TYPE_TO_CATEGORY[row.property_type?.toLowerCase()] || 'Casa';
  const transaction: TransactionType =
    row.operation?.toLowerCase() === 'alquiler' ? 'Alquiler' : 'Venta';
  const priceUSD = Number(row.price_usd ?? 0) || (row.price_hnl ? Math.round(Number(row.price_hnl) / 25.4) : 0);

  return {
    id: row.id,
    code: row.code,
    slug: row.slug,
    title: row.title,
    transaction,
    category,
    priceUSD,
    priceHNL: row.price_hnl !== null ? Number(row.price_hnl) : null,
    city: row.city,
    neighborhood: row.zone,
    address: `${row.zone}, ${row.city}, Honduras`,
    bedrooms: Number(row.bedrooms ?? 0),
    bathrooms: Number(row.bathrooms ?? 0),
    parking: 0,
    areaValue: Number(row.area_m2 ?? 0),
    areaUnit: category === 'Terreno' ? 'v²' : 'm²',
    images: isSafeImageUrl(row.image_url) ? [row.image_url as string] : [],
    description: row.description || 'Propiedad verificada en Honduras.',
    features: [
      `${category} en ${transaction.toLowerCase()}`,
      `Ubicación: ${row.zone}, ${row.city}`,
      ...(Number(row.area_m2) > 0 ? [`Área: ${row.area_m2} m²`] : []),
    ],
    agentId: 'usr-luis',
    featured: true,
    isActive: row.is_active,
    publishedAt: row.created_at?.slice(0, 10) || '',
  };
}

/**
 * Fetches active properties from `public.properties` (public SELECT allowed where `is_active = true`).
 */
export async function fetchActiveProperties(): Promise<{
  data: Property[] | null;
  error: string | null;
}> {
  if (!supabase) return { data: null, error: null };

  try {
    const { data, error } = await supabase
      .from('properties')
      .select(
        'id, code, slug, title, city, zone, property_type, operation, price_usd, price_hnl, bedrooms, bathrooms, area_m2, description, image_url, is_active, created_at'
      )
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      return { data: null, error: error.message };
    }

    const mapped = ((data || []) as DbPropertyRow[]).map(mapDbPropertyToApp);
    return { data: mapped, error: null };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'No se pudieron cargar las propiedades.',
    };
  }
}

/**
 * Reads active weekly schedule rows from `public.agent_schedule`.
 */
export async function fetchAgentSchedule(): Promise<AgentScheduleConfig> {
  if (!supabase) {
    return {
      activeWeekdays: new Set(DEFAULT_ACTIVE_WEEKDAYS),
      rowsByWeekday: new Map(DEFAULT_SCHEDULE_MAP),
      hasRemoteConfig: false,
    };
  }

  try {
    const { data, error } = await supabase
      .from('agent_schedule')
      .select('id, day_of_week, start_time, end_time, slot_interval_minutes, is_active')
      .eq('is_active', true);

    if (error || !Array.isArray(data) || data.length === 0) {
      return {
        activeWeekdays: new Set(DEFAULT_ACTIVE_WEEKDAYS),
        rowsByWeekday: new Map(DEFAULT_SCHEDULE_MAP),
        hasRemoteConfig: false,
      };
    }

    const activeWeekdays = new Set<number>();
    const rowsByWeekday = new Map<number, AgentScheduleRow>();

    for (const row of data as AgentScheduleRow[]) {
      const dayNum = Number(row.day_of_week);
      if (Number.isInteger(dayNum) && dayNum >= 0 && dayNum <= 6 && row.is_active) {
        activeWeekdays.add(dayNum);
        rowsByWeekday.set(dayNum, {
          ...row,
          day_of_week: dayNum,
          start_time: String(row.start_time || '09:00').slice(0, 5),
          end_time: String(row.end_time || '16:30').slice(0, 5),
          slot_interval_minutes: Number(row.slot_interval_minutes) || 90,
          is_active: true,
        });
      }
    }

    return {
      activeWeekdays,
      rowsByWeekday,
      hasRemoteConfig: true,
    };
  } catch {
    return {
      activeWeekdays: new Set(DEFAULT_ACTIVE_WEEKDAYS),
      rowsByWeekday: new Map(DEFAULT_SCHEDULE_MAP),
      hasRemoteConfig: false,
    };
  }
}

/**
 * Calls RPC `get_unavailable_slots(target_date)` -> returns `{ blocked_time, is_full_day }[]`.
 * Never queries `appointments` or `blocked_slots` publicly.
 */
export async function fetchUnavailableSlots(targetDateISO: string): Promise<{
  data: UnavailableSlotsResult | null;
  error: string | null;
}> {
  if (!supabase) {
    return { data: null, error: null };
  }

  try {
    const { data, error } = await supabase.rpc('get_unavailable_slots', {
      target_date: targetDateISO,
    });

    if (error) {
      return { data: null, error: error.message };
    }

    const unavailableSlotKeys = new Set<string>();
    let isFullDay = false;

    if (Array.isArray(data)) {
      for (const item of data) {
        if (item && typeof item === 'object') {
          const rec = item as { blocked_time?: string | null; is_full_day?: boolean };
          if (rec.is_full_day === true || rec.blocked_time === null) {
            isFullDay = true;
          }
          if (typeof rec.blocked_time === 'string' && rec.blocked_time.trim()) {
            const key = normalizeSlotKey(rec.blocked_time);
            if (slotToMinutes(key) >= 0) {
              unavailableSlotKeys.add(key);
            }
          }
        }
      }
    }

    return {
      data: { unavailableSlotKeys, isFullDay },
      error: null,
    };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'No se pudo consultar la disponibilidad.',
    };
  }
}

/**
 * Subscribes to `calendar-sync` channel listening for INSERTs on `calendar_sync_events`.
 */
export function subscribeToCalendarSync(
  selectedDateISO: string,
  onAffectedDate: (affectedDate: string | null) => void
): () => void {
  if (!supabase) return () => {};

  let channel: RealtimeChannel | null = null;
  try {
    channel = supabase
      .channel('calendar-sync')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'calendar_sync_events',
        },
        (payload) => {
          const record = payload.new as Record<string, unknown> | undefined;
          const rawDate = record?.affected_date;
          const affectedDate =
            typeof rawDate === 'string' && rawDate.length >= 10 ? rawDate.slice(0, 10) : null;

          if (!affectedDate || affectedDate === selectedDateISO) {
            onAffectedDate(affectedDate);
          }
        }
      )
      .subscribe();
  } catch {
    return () => {};
  }

  return () => {
    if (channel && supabase) {
      supabase.removeChannel(channel).catch(() => {});
    }
  };
}

export interface CreateAppointmentPayload {
  propertyId: string; // uuid from public.properties
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  visitType: 'presencial' | 'virtual';
  appointmentDate: string; // YYYY-MM-DD (America/Tegucigalpa)
  startTime: string; // e.g. "09:00 AM" -> normalized to "09:00:00"
  notes?: string;
}

export interface InsertAppointmentResult {
  ok: boolean;
  conflict?: boolean;
  errorMessage?: string;
}

/**
 * Public INSERT into `public.appointments` (aligned with SQL schema & webhook).
 * Never performs a public SELECT.
 */
export async function insertAppointment(
  payload: CreateAppointmentPayload
): Promise<InsertAppointmentResult> {
  if (!supabase) {
    return { ok: true };
  }

  if (!isUuid(payload.propertyId)) {
    return {
      ok: false,
      errorMessage:
        'Esta propiedad está en modo demo local. Publica la propiedad en Supabase (/admin) antes de agendar citas reales.',
    };
  }

  try {
    const startTimeHHMM = normalizeSlotKey(payload.startTime);
    const startTimeSql = `${startTimeHHMM}:00`;

    const { error } = await supabase.from('appointments').insert({
      property_id: payload.propertyId,
      client_name: payload.clientName,
      client_phone: payload.clientPhone,
      client_email: payload.clientEmail || null,
      visit_type: payload.visitType,
      appointment_date: payload.appointmentDate,
      start_time: startTimeSql,
      notes: payload.notes || null,
      status: 'confirmada',
    });

    if (error) {
      const code = (error as { code?: string }).code;
      if (code === '23505' || /23505|duplicate key|unique constraint|unique_active_appointment_slot/i.test(error.message)) {
        return {
          ok: false,
          conflict: true,
          errorMessage:
            'Este horario acaba de ser ocupado por otro cliente. Actualizamos la disponibilidad; por favor selecciona otro horario.',
        };
      }
      return {
        ok: false,
        errorMessage: 'No fue posible registrar tu cita en este momento. Intenta de nuevo.',
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      errorMessage: 'Error de conexión al registrar la cita. Verifica tu internet e intenta nuevamente.',
    };
  }
}

/**
 * Calls RPC `get_public_search_requests()` -> returns approved public buyer searches with ZERO PII.
 */
export async function fetchPublicSearchRequests(): Promise<{
  data: BuyerRequest[] | null;
  error: string | null;
}> {
  if (!supabase) {
    return { data: null, error: null };
  }

  try {
    const { data, error } = await supabase.rpc('get_public_search_requests');
    if (error) {
      return { data: null, error: error.message };
    }

    if (!Array.isArray(data)) {
      return { data: [], error: null };
    }

    const mapped: BuyerRequest[] = data.map((row, index) => {
      const rec = row as Record<string, unknown>;
      const op: TransactionType =
        typeof rec.operation === 'string' && rec.operation.toLowerCase() === 'alquiler'
          ? 'Alquiler'
          : 'Venta';
      return {
        id: String(rec.id ?? `pub-req-${index}`),
        title: String(rec.title ?? 'Búsqueda de propiedad'),
        transaction: op,
        category: 'Casa',
        city: String(rec.city ?? 'Honduras'),
        budgetUSD: 0,
        budgetText: typeof rec.budget_text === 'string' ? rec.budget_text : undefined,
        description: String(rec.description ?? ''),
        clientName: 'Cliente verificado',
        clientPhone: '',
        createdAt: formatCreatedAtFromISO(
          typeof rec.created_at === 'string' ? rec.created_at : null
        ),
      };
    });

    return { data: mapped, error: null };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'No se pudieron cargar las búsquedas públicas.',
    };
  }
}

export interface CreatePropertyRequestPayload {
  requestType: 'busqueda' | 'vender_alquilar';
  title: string;
  description: string;
  city: string;
  operation: 'venta' | 'alquiler';
  budgetText?: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
}

/**
 * Public INSERT into `public.property_requests` (aligned with SQL schema & webhook).
 */
export async function insertPropertyRequest(
  payload: CreatePropertyRequestPayload
): Promise<{ ok: boolean; errorMessage?: string }> {
  if (!supabase) {
    return { ok: true };
  }

  try {
    const { error } = await supabase.from('property_requests').insert({
      request_type: payload.requestType,
      title: payload.title,
      description: payload.description,
      city: payload.city,
      operation: payload.operation,
      budget_text: payload.budgetText || null,
      client_name: payload.clientName,
      client_phone: payload.clientPhone,
      client_email: payload.clientEmail || null,
      is_approved: false,
    });

    if (error) {
      return {
        ok: false,
        errorMessage: 'No se pudo enviar tu solicitud en este momento. Intenta de nuevo.',
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      errorMessage: 'Error de conexión al enviar tu solicitud. Verifica tu red e intenta nuevamente.',
    };
  }
}

// =====================================================================
// AUTHENTICATED ADMIN OPERATIONS (require active Supabase Auth session)
// =====================================================================

export async function adminFetchAppointments(): Promise<{
  data: AdminAppointmentRow[];
  error: string | null;
}> {
  if (!supabase) return { data: [], error: 'Supabase no configurado.' };
  const { data, error } = await supabase
    .from('appointments')
    .select(
      'id, property_id, client_name, client_phone, client_email, visit_type, appointment_date, start_time, notes, status, created_at, properties(code, title, city, zone)'
    )
    .order('appointment_date', { ascending: false })
    .order('start_time', { ascending: true });

  if (error) return { data: [], error: error.message };
  return { data: (data || []) as unknown as AdminAppointmentRow[], error: null };
}

export async function adminUpdateAppointmentStatus(
  id: string,
  status: 'confirmada' | 'cancelada' | 'completada'
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase no configurado.' };
  const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
  return { error: error ? error.message : null };
}

export async function adminFetchRequests(): Promise<{
  data: AdminPropertyRequestRow[];
  error: string | null;
}> {
  if (!supabase) return { data: [], error: 'Supabase no configurado.' };
  const { data, error } = await supabase
    .from('property_requests')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return { data: [], error: error.message };
  return { data: (data || []) as AdminPropertyRequestRow[], error: null };
}

export async function adminSetRequestApproval(
  id: string,
  isApproved: boolean
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase no configurado.' };
  const { error } = await supabase
    .from('property_requests')
    .update({ is_approved: isApproved })
    .eq('id', id);
  return { error: error ? error.message : null };
}

export async function adminDeleteRequest(id: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase no configurado.' };
  const { error } = await supabase.from('property_requests').delete().eq('id', id);
  return { error: error ? error.message : null };
}

export async function adminFetchAllProperties(): Promise<{
  data: DbPropertyRow[];
  error: string | null;
}> {
  if (!supabase) return { data: [], error: 'Supabase no configurado.' };
  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return { data: [], error: error.message };
  return { data: (data || []) as DbPropertyRow[], error: null };
}

export interface AdminCreatePropertyInput {
  code: string;
  title: string;
  city: string;
  zone: string;
  property_type: 'casa' | 'apartamento' | 'terreno' | 'local' | 'oficina' | 'bodega';
  operation: 'venta' | 'alquiler';
  price_usd: number | null;
  price_hnl: number | null;
  bedrooms: number;
  bathrooms: number;
  area_m2: number | null;
  description: string;
  image_url: string;
}

export async function adminCreateProperty(
  input: AdminCreatePropertyInput
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase no configurado.' };
  const slug = slugifyText(`${input.title}-${input.code}`);
  const { error } = await supabase.from('properties').insert({
    ...input,
    slug,
    is_active: true,
  });
  return { error: error ? error.message : null };
}

export async function adminTogglePropertyActive(
  id: string,
  isActive: boolean
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase no configurado.' };
  const { error } = await supabase.from('properties').update({ is_active: isActive }).eq('id', id);
  return { error: error ? error.message : null };
}

export async function adminDeleteProperty(id: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase no configurado.' };
  const { error } = await supabase.from('properties').delete().eq('id', id);
  return { error: error ? error.message : null };
}

export async function adminFetchAllSchedule(): Promise<{
  data: AgentScheduleRow[];
  error: string | null;
}> {
  if (!supabase) return { data: [], error: 'Supabase no configurado.' };
  const { data, error } = await supabase
    .from('agent_schedule')
    .select('id, day_of_week, start_time, end_time, slot_interval_minutes, is_active')
    .order('day_of_week', { ascending: true });

  if (error) return { data: [], error: error.message };
  return {
    data: ((data || []) as AgentScheduleRow[]).map((r) => ({
      ...r,
      start_time: String(r.start_time || '09:00').slice(0, 5),
      end_time: String(r.end_time || '16:30').slice(0, 5),
    })),
    error: null,
  };
}

export async function adminUpsertScheduleRow(
  row: AgentScheduleRow
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase no configurado.' };
  const { error } = await supabase.from('agent_schedule').upsert(
    {
      day_of_week: row.day_of_week,
      start_time: row.start_time.slice(0, 5),
      end_time: row.end_time.slice(0, 5),
      slot_interval_minutes: row.slot_interval_minutes,
      is_active: row.is_active,
    },
    { onConflict: 'day_of_week' }
  );
  return { error: error ? error.message : null };
}

export async function adminFetchBlockedSlots(): Promise<{
  data: BlockedSlotRow[];
  error: string | null;
}> {
  if (!supabase) return { data: [], error: 'Supabase no configurado.' };
  const { data, error } = await supabase
    .from('blocked_slots')
    .select('id, block_date, start_time, reason, created_at')
    .order('block_date', { ascending: true });

  if (error) return { data: [], error: error.message };
  return { data: (data || []) as BlockedSlotRow[], error: null };
}

export async function adminAddBlockedSlot(params: {
  block_date: string;
  start_time: string | null; // null = full day
  reason: string;
}): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase no configurado.' };
  const { error } = await supabase.from('blocked_slots').insert({
    block_date: params.block_date,
    start_time: params.start_time ? `${normalizeSlotKey(params.start_time)}:00` : null,
    reason: params.reason.trim() || null,
  });
  return { error: error ? error.message : null };
}

export async function adminDeleteBlockedSlot(id: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase no configurado.' };
  const { error } = await supabase.from('blocked_slots').delete().eq('id', id);
  return { error: error ? error.message : null };
}

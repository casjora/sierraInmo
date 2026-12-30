import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from './supabase';
import {
  formatCreatedAtFromISO,
  normalizeSlotKey,
  slotToMinutes,
} from './timezone';
import { BuyerRequest, PropertyCategory, TransactionType } from '../types';

export interface UnavailableSlotsResult {
  unavailableSlotKeys: Set<string>;
  isFullDay: boolean;
}

export interface AgentScheduleConfig {
  activeWeekdays: Set<number>; // 0=Sun..6=Sat
  hasRemoteConfig: boolean;
}

export const DEFAULT_ACTIVE_WEEKDAYS = new Set<number>([1, 2, 3, 4, 5, 6]); // Lun-Sáb

/**
 * Reads active weekdays from `agent_schedule` (public read-only schedule table).
 * Never queries `appointments` or `property_requests`.
 */
export async function fetchAgentSchedule(): Promise<AgentScheduleConfig> {
  if (!supabase) {
    return { activeWeekdays: new Set(DEFAULT_ACTIVE_WEEKDAYS), hasRemoteConfig: false };
  }

  try {
    const { data, error } = await supabase
      .from('agent_schedule')
      .select('day_of_week, is_active');

    if (error || !Array.isArray(data) || data.length === 0) {
      return { activeWeekdays: new Set(DEFAULT_ACTIVE_WEEKDAYS), hasRemoteConfig: false };
    }

    const activeWeekdays = new Set<number>();
    for (const row of data as Array<{ day_of_week?: number | string; is_active?: boolean }>) {
      if (row.is_active === false) continue;
      const dayNum = Number(row.day_of_week);
      if (Number.isInteger(dayNum) && dayNum >= 0 && dayNum <= 6) {
        activeWeekdays.add(dayNum);
      }
    }

    if (activeWeekdays.size === 0) {
      return { activeWeekdays: new Set(DEFAULT_ACTIVE_WEEKDAYS), hasRemoteConfig: true };
    }

    return { activeWeekdays, hasRemoteConfig: true };
  } catch {
    return { activeWeekdays: new Set(DEFAULT_ACTIVE_WEEKDAYS), hasRemoteConfig: false };
  }
}

/**
 * Calls RPC `get_unavailable_slots(target_date)` safely without doing a public SELECT on `appointments`.
 * Handles common return shapes (array of strings, array of objects with slot/is_full_day, or single object).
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

    const addSlot = (raw?: unknown) => {
      if (typeof raw !== 'string' || !raw.trim()) return;
      const key = normalizeSlotKey(raw);
      if (slotToMinutes(key) >= 0) {
        unavailableSlotKeys.add(key);
      }
    };

    if (Array.isArray(data)) {
      for (const item of data) {
        if (typeof item === 'string') {
          addSlot(item);
        } else if (item && typeof item === 'object') {
          const rec = item as Record<string, unknown>;
          if (rec.is_full_day === true || rec.full_day === true) {
            isFullDay = true;
          }
          addSlot(rec.slot_time ?? rec.time_slot ?? rec.start_time ?? rec.slot ?? rec.appointment_time);
        }
      }
    } else if (data && typeof data === 'object') {
      const rec = data as Record<string, unknown>;
      if (rec.is_full_day === true || rec.full_day === true) {
        isFullDay = true;
      }
      const list = rec.unavailable_slots ?? rec.slots;
      if (Array.isArray(list)) {
        for (const s of list) addSlot(s);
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
 * Triggers callback whenever `affected_date` matches `selectedDateISO` (or is omitted for global changes).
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
  propertyId: string;
  propertyCode: string;
  propertyTitle: string;
  agentName: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  appointmentDate: string; // YYYY-MM-DD (America/Tegucigalpa)
  timeSlot: string; // e.g. "09:00" or "09:00 AM"
  modality: 'Presencial' | 'Videollamada';
  notes?: string;
}

export interface InsertAppointmentResult {
  ok: boolean;
  conflict?: boolean;
  errorMessage?: string;
}

/**
 * Inserts a new appointment into `appointments` (NO public SELECT).
 * Maps PostgreSQL error code `23505` to `conflict: true`.
 */
export async function insertAppointment(
  payload: CreateAppointmentPayload
): Promise<InsertAppointmentResult> {
  if (!supabase) {
    return { ok: true };
  }

  try {
    const normalizedTime = normalizeSlotKey(payload.timeSlot);
    const { error } = await supabase.from('appointments').insert({
      property_code: payload.propertyCode,
      property_title: payload.propertyTitle,
      agent_name: payload.agentName,
      client_name: payload.clientName,
      client_phone: payload.clientPhone,
      client_email: payload.clientEmail,
      appointment_date: payload.appointmentDate,
      time_slot: normalizedTime,
      modality: payload.modality,
      notes: payload.notes || null,
      status: 'confirmada',
    });

    if (error) {
      const code = (error as { code?: string }).code;
      if (code === '23505' || /23505|duplicate key|unique constraint/i.test(error.message)) {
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

const VALID_CATEGORIES = new Set<PropertyCategory>([
  'Casa',
  'Apartamento',
  'Oficina',
  'Local',
  'Bodega',
  'Terreno',
]);

function normalizeCategory(raw: unknown): PropertyCategory {
  if (typeof raw === 'string' && VALID_CATEGORIES.has(raw as PropertyCategory)) {
    return raw as PropertyCategory;
  }
  return 'Casa';
}

function normalizeTransaction(raw: unknown): TransactionType {
  if (typeof raw === 'string' && raw.toLowerCase().includes('alquil')) {
    return 'Alquiler';
  }
  return 'Venta';
}

/**
 * Calls RPC `get_public_search_requests` to fetch approved public buyer searches.
 * Never performs a public SELECT on `property_requests`.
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
      return {
        id: String(rec.id ?? `pub-req-${index}`),
        title: String(rec.title ?? 'Búsqueda de propiedad'),
        transaction: normalizeTransaction(rec.transaction_type ?? rec.transaction ?? rec.operation),
        category: normalizeCategory(rec.category ?? rec.property_type),
        city: String(rec.city ?? 'Honduras'),
        budgetUSD: Number(rec.budget_usd ?? rec.budget ?? 0) || 0,
        description: String(rec.description ?? ''),
        clientName: String(rec.client_name ?? 'Cliente verificado'),
        clientPhone: '', // Public RPC intentionally does not expose client phone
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
  transaction: TransactionType;
  category: PropertyCategory;
  city: string;
  budgetUSD?: number;
  description: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
}

/**
 * Inserts a new buyer search (`busqueda`) or owner listing lead (`vender_alquilar`)
 * into `property_requests` (NO public SELECT).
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
      transaction_type: payload.transaction,
      category: payload.category,
      city: payload.city,
      budget_usd: payload.budgetUSD && payload.budgetUSD > 0 ? payload.budgetUSD : null,
      description: payload.description,
      client_name: payload.clientName,
      client_phone: payload.clientPhone,
      client_email: payload.clientEmail || null,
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

export const HONDURAS_TZ = 'America/Tegucigalpa';
export const MAX_BOOKING_DAYS_AHEAD = 30;
export const MIN_ADVANCE_MINUTES = 120;
export const APPOINTMENT_DURATION_MINUTES = 90;

const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const MONTHS_SHORT_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

export interface HondurasNowParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number; // 0-23
  minute: number; // 0-59
  dateISO: string; // YYYY-MM-DD
  minutesOfDay: number;
}

const hnPartsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: HONDURAS_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function getHondurasNow(referenceDate: Date = new Date()): HondurasNowParts {
  const parts = hnPartsFormatter.formatToParts(referenceDate);
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = Number(part.value);
    }
  }
  const year = map.year;
  const month = map.month;
  const day = map.day;
  const hour = map.hour === 24 ? 0 : map.hour;
  const minute = map.minute;

  const dateISO = formatDateISO(year, month, day);
  return {
    year,
    month,
    day,
    hour,
    minute,
    dateISO,
    minutesOfDay: hour * 60 + minute,
  };
}

export function formatDateISO(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseDateISO(dateISO: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateISO.split('-').map(Number);
  return { year: y, month: m, day: d };
}

/**
 * Computes day difference (target - base) using strict UTC midnight arithmetic on calendar dates
 * derived in America/Tegucigalpa, avoiding browser local timezone drift.
 */
export function diffCalendarDays(targetISO: string, baseISO: string): number {
  const t = parseDateISO(targetISO);
  const b = parseDateISO(baseISO);
  const tMs = Date.UTC(t.year, t.month - 1, t.day);
  const bMs = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((tMs - bMs) / 86_400_000);
}

export function addCalendarDays(dateISO: string, days: number): string {
  const { year, month, day } = parseDateISO(dateISO);
  const dt = new Date(Date.UTC(year, month - 1, day + days));
  return formatDateISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/**
 * Returns day of week for a Honduras calendar date: 0 = Sunday, 1 = Monday, ..., 6 = Saturday.
 */
export function getWeekdayForDateISO(dateISO: string): number {
  const { year, month, day } = parseDateISO(dateISO);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function getMonthNameES(month1Based: number): string {
  return MONTHS_ES[month1Based - 1] || '';
}

export function formatDateLabelHN(dateISO: string): string {
  const { year, month, day } = parseDateISO(dateISO);
  return `${day} ${MONTHS_SHORT_ES[month - 1] || ''} ${year}`;
}

export function formatCreatedAtFromISO(isoString?: string | null): string {
  if (!isoString) {
    return formatDateLabelHN(getHondurasNow().dateISO);
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return String(isoString);
  }
  const hn = getHondurasNow(date);
  return formatDateLabelHN(hn.dateISO);
}

/**
 * Returns 1-based Monday index (0=Mon .. 6=Sun) for calendar grid rendering.
 */
export function getFirstWeekdayMondayIndex(year: number, month1Based: number): number {
  const sundayIndex = new Date(Date.UTC(year, month1Based - 1, 1)).getUTCDay();
  return (sundayIndex + 6) % 7;
}

export function getDaysInMonth(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

/**
 * Parses a slot label like "09:00 AM", "01:30 PM", "13:30", or "13:30:00" into minutes since midnight.
 */
export function slotToMinutes(slot: string): number {
  const trimmed = slot.trim().toUpperCase();
  const ampmMatch = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/);
  if (ampmMatch) {
    let hour = Number(ampmMatch[1]);
    const minute = Number(ampmMatch[2]);
    const period = ampmMatch[3];
    if (period === 'AM' && hour === 12) hour = 0;
    if (period === 'PM' && hour !== 12) hour += 12;
    return hour * 60 + minute;
  }

  const h24Match = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (h24Match) {
    return Number(h24Match[1]) * 60 + Number(h24Match[2]);
  }
  return -1;
}

export function minutesToSlotLabel(totalMinutes: number): string {
  const h24 = Math.floor(totalMinutes / 60) % 24;
  const min = totalMinutes % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(min).padStart(2, '0')} ${period}`;
}

export function normalizeSlotKey(slot: string): string {
  const minutes = slotToMinutes(slot);
  if (minutes < 0) return slot.trim();
  const h24 = Math.floor(minutes / 60) % 24;
  const min = minutes % 60;
  return `${String(h24).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function isSlotTooSoonToday(dateISO: string, slot: string, now?: HondurasNowParts): boolean {
  const current = now ?? getHondurasNow();
  if (dateISO !== current.dateISO) return false;
  const slotMin = slotToMinutes(slot);
  if (slotMin < 0) return true;
  return slotMin < current.minutesOfDay + MIN_ADVANCE_MINUTES;
}

export function isDateWithinBookingWindow(
  dateISO: string,
  now?: HondurasNowParts
): { allowed: boolean; reason?: 'past' | 'beyond_30_days' } {
  const current = now ?? getHondurasNow();
  const diff = diffCalendarDays(dateISO, current.dateISO);
  if (diff < 0) return { allowed: false, reason: 'past' };
  if (diff > MAX_BOOKING_DAYS_AHEAD) return { allowed: false, reason: 'beyond_30_days' };
  return { allowed: true };
}

export function validateHondurasDateAndTime(params: {
  dateISO: string;
  slot: string;
  activeWeekdays: Set<number>;
  fullDayBlocked: boolean;
  now?: HondurasNowParts;
}): { valid: boolean; message?: string } {
  const current = params.now ?? getHondurasNow();
  const windowCheck = isDateWithinBookingWindow(params.dateISO, current);
  if (!windowCheck.allowed) {
    return {
      valid: false,
      message:
        windowCheck.reason === 'past'
          ? 'No es posible agendar en fechas pasadas (hora de Honduras).'
          : 'Solo puedes agendar visitas dentro de los próximos 30 días.',
    };
  }
  const weekday = getWeekdayForDateISO(params.dateISO);
  if (!params.activeWeekdays.has(weekday)) {
    return {
      valid: false,
      message: 'El asesor no atiende este día de la semana.',
    };
  }
  if (params.fullDayBlocked) {
    return {
      valid: false,
      message: 'Este día está bloqueado por completo. Selecciona otra fecha.',
    };
  }
  if (isSlotTooSoonToday(params.dateISO, params.slot, current)) {
    return {
      valid: false,
      message: 'Las citas de hoy requieren al menos 2 horas de anticipación.',
    };
  }
  return { valid: true };
}

export function isValidHondurasPhone(raw: string): boolean {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  return /^\+504\d{8}$/.test(cleaned);
}

export function normalizeHondurasPhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  if (/^\+504\d{8}$/.test(cleaned)) {
    return `+504 ${cleaned.slice(4, 8)}-${cleaned.slice(8, 12)}`;
  }
  return raw.trim();
}

function toGCalDateTime(dateISO: string, totalMinutes: number): string {
  const { year, month, day } = parseDateISO(dateISO);
  const extraDays = Math.floor(totalMinutes / 1440);
  const minsInDay = totalMinutes % 1440;
  const dt = new Date(Date.UTC(year, month - 1, day + extraDays));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const h = String(Math.floor(minsInDay / 60)).padStart(2, '0');
  const min = String(minsInDay % 60).padStart(2, '0');
  return `${y}${m}${d}T${h}${min}00`;
}

export function buildGoogleCalendarUrl(params: {
  title: string;
  dateISO: string;
  timeSlot: string;
  durationMinutes?: number;
  details: string;
  location: string;
}): string {
  const startMin = slotToMinutes(params.timeSlot);
  const duration = params.durationMinutes ?? APPOINTMENT_DURATION_MINUTES;
  if (startMin < 0) {
    return 'https://calendar.google.com/calendar/render';
  }

  const startStr = toGCalDateTime(params.dateISO, startMin);
  const endStr = toGCalDateTime(params.dateISO, startMin + duration);

  const url = new URL('https://calendar.google.com/calendar/render');
  url.searchParams.set('action', 'TEMPLATE');
  url.searchParams.set('text', params.title);
  url.searchParams.set('dates', `${startStr}/${endStr}`);
  url.searchParams.set('details', params.details);
  url.searchParams.set('location', params.location);
  url.searchParams.set('ctz', HONDURAS_TZ);
  return url.toString();
}

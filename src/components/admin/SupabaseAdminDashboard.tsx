import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Inbox,
  Loader2,
  LogOut,
  MessageCircle,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  adminAddBlockedSlot,
  adminCreateProperty,
  adminDeleteBlockedSlot,
  adminDeleteProperty,
  adminDeleteRequest,
  adminFetchAllProperties,
  adminFetchAllSchedule,
  adminFetchAppointments,
  adminFetchBlockedSlots,
  adminFetchRequests,
  adminSetRequestApproval,
  adminTogglePropertyActive,
  adminUpdateAppointmentStatus,
  adminUpsertScheduleRow,
  DEFAULT_SCHEDULE_ROWS,
} from '../../lib/supabaseService';
import { minutesToSlotLabel, slotToMinutes } from '../../lib/timezone';
import {
  AdminAppointmentRow,
  AdminPropertyRequestRow,
  AgentScheduleRow,
  BlockedSlotRow,
} from '../../types';
import { buildWhatsAppUrl, formatUSD } from '../../utils/format';
import { SafeImage } from '../SafeImage';

type AdminTab = 'citas' | 'solicitudes' | 'propiedades' | 'horarios';

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const WEEKDAY_LABELS: Record<number, string> = {
  0: 'Domingo',
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
};

function formatDbTime(timeStr?: string | null): string {
  if (!timeStr) return 'Día completo';
  const mins = slotToMinutes(timeStr);
  return mins >= 0 ? minutesToSlotLabel(mins) : timeStr.slice(0, 5);
}

function isValidOptionalImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

interface AdminDbProperty {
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

export const SupabaseAdminDashboard: React.FC = () => {
  const { currentUser, logout, refreshProperties } = useApp();

  const [tab, setTab] = useState<AdminTab>('citas');
  const [loading, setLoading] = useState(true);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [appointments, setAppointments] = useState<AdminAppointmentRow[]>([]);
  const [aptFilter, setAptFilter] = useState<'todas' | 'confirmada' | 'completada' | 'cancelada'>('todas');

  const [requests, setRequests] = useState<AdminPropertyRequestRow[]>([]);
  const [reqFilter, setReqFilter] = useState<'todas' | 'busqueda' | 'vender_alquilar'>('todas');

  const [properties, setProperties] = useState<AdminDbProperty[]>([]);
  const [showCreateProp, setShowCreateProp] = useState(false);
  const [creatingProp, setCreatingProp] = useState(false);
  const [propForm, setPropForm] = useState({
    code: '',
    title: '',
    city: 'Tegucigalpa',
    zone: '',
    property_type: 'casa' as 'casa' | 'apartamento' | 'terreno' | 'local' | 'oficina' | 'bodega',
    operation: 'venta' as 'venta' | 'alquiler',
    price_usd: '',
    price_hnl: '',
    bedrooms: '0',
    bathrooms: '0',
    area_m2: '',
    image_url: '',
    description: '',
  });

  const [scheduleRows, setScheduleRows] = useState<AgentScheduleRow[]>(() =>
    DEFAULT_SCHEDULE_ROWS.map((r) => ({ ...r }))
  );
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlotRow[]>([]);
  const [blockForm, setBlockForm] = useState({
    block_date: '',
    full_day: true,
    start_time: '09:00',
    reason: '',
  });

  const [confirmDelete, setConfirmDelete] = useState<{
    kind: 'request' | 'property' | 'block';
    id: string;
  } | null>(null);

  const flashSuccess = (msg: string) => {
    setBannerError(null);
    setBannerSuccess(msg);
    setTimeout(() => {
      setBannerSuccess((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setBannerError(null);

    const [aptRes, reqRes, propRes, schedRes, blockRes] = await Promise.all([
      adminFetchAppointments(),
      adminFetchRequests(),
      adminFetchAllProperties(),
      adminFetchAllSchedule(),
      adminFetchBlockedSlots(),
    ]);

    const errors = [aptRes.error, reqRes.error, propRes.error, schedRes.error, blockRes.error].filter(
      Boolean
    ) as string[];
    if (errors.length > 0) {
      setBannerError(
        `No se pudieron leer algunas tablas de Supabase: ${errors[0]}. Verifica las políticas RLS para usuarios autenticados.`
      );
    }

    setAppointments(aptRes.data);
    setRequests(reqRes.data);
    setProperties(propRes.data);

    const byDay = new Map<number, AgentScheduleRow>();
    DEFAULT_SCHEDULE_ROWS.forEach((d) => byDay.set(d.day_of_week, { ...d }));
    schedRes.data.forEach((r) => byDay.set(r.day_of_week, r));
    setScheduleRows(
      WEEKDAY_ORDER.map((day) => byDay.get(day)!).filter(Boolean)
    );

    setBlockedSlots(blockRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAptStatus = async (
    id: string,
    status: 'confirmada' | 'cancelada' | 'completada'
  ) => {
    setBusyId(id);
    const { error } = await adminUpdateAppointmentStatus(id, status);
    setBusyId(null);
    if (error) {
      setBannerError(`Error al actualizar cita: ${error}`);
      return;
    }
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    flashSuccess(`Cita marcada como ${status}.`);
  };

  const handleToggleRequestApproval = async (req: AdminPropertyRequestRow) => {
    setBusyId(req.id);
    const next = !req.is_approved;
    const { error } = await adminSetRequestApproval(req.id, next);
    setBusyId(null);
    if (error) {
      setBannerError(`Error al actualizar solicitud: ${error}`);
      return;
    }
    setRequests((prev) =>
      prev.map((r) => (r.id === req.id ? { ...r, is_approved: next } : r))
    );
    flashSuccess(next ? 'Búsqueda aprobada y visible en el portal.' : 'Búsqueda ocultada del portal.');
  };

  const handleDeleteConfirmed = async () => {
    if (!confirmDelete) return;
    const { kind, id } = confirmDelete;
    setConfirmDelete(null);
    setBusyId(id);

    if (kind === 'request') {
      const { error } = await adminDeleteRequest(id);
      setBusyId(null);
      if (error) {
        setBannerError(`No se pudo eliminar la solicitud: ${error}`);
        return;
      }
      setRequests((prev) => prev.filter((r) => r.id !== id));
      flashSuccess('Solicitud eliminada.');
    } else if (kind === 'property') {
      const { error } = await adminDeleteProperty(id);
      setBusyId(null);
      if (error) {
        setBannerError(`No se pudo eliminar la propiedad (puede tener citas vinculadas): ${error}`);
        return;
      }
      setProperties((prev) => prev.filter((p) => p.id !== id));
      await refreshProperties();
      flashSuccess('Propiedad eliminada.');
    } else if (kind === 'block') {
      const { error } = await adminDeleteBlockedSlot(id);
      setBusyId(null);
      if (error) {
        setBannerError(`No se pudo eliminar el bloqueo: ${error}`);
        return;
      }
      setBlockedSlots((prev) => prev.filter((b) => b.id !== id));
      flashSuccess('Bloqueo eliminado.');
    }
  };

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setBannerError(null);

    if (!isValidOptionalImageUrl(propForm.image_url)) {
      setBannerError('La URL de imagen debe comenzar con https://, http:// o / (o dejarse vacía).');
      return;
    }

    setCreatingProp(true);
    const { error } = await adminCreateProperty({
      code: propForm.code.trim().toUpperCase(),
      title: propForm.title.trim(),
      city: propForm.city.trim(),
      zone: propForm.zone.trim(),
      property_type: propForm.property_type,
      operation: propForm.operation,
      price_usd: propForm.price_usd ? Number(propForm.price_usd) : null,
      price_hnl: propForm.price_hnl ? Number(propForm.price_hnl) : null,
      bedrooms: Math.max(0, Number(propForm.bedrooms) || 0),
      bathrooms: Math.max(0, Number(propForm.bathrooms) || 0),
      area_m2: propForm.area_m2 ? Number(propForm.area_m2) : null,
      description: propForm.description.trim(),
      image_url: propForm.image_url.trim(),
    });
    setCreatingProp(false);

    if (error) {
      setBannerError(`No se pudo crear la propiedad: ${error}`);
      return;
    }

    setPropForm({
      code: '',
      title: '',
      city: 'Tegucigalpa',
      zone: '',
      property_type: 'casa',
      operation: 'venta',
      price_usd: '',
      price_hnl: '',
      bedrooms: '0',
      bathrooms: '0',
      area_m2: '',
      image_url: '',
      description: '',
    });
    setShowCreateProp(false);
    const refreshed = await adminFetchAllProperties();
    if (!refreshed.error) setProperties(refreshed.data);
    await refreshProperties();
    flashSuccess('Propiedad creada y publicada en el catálogo.');
  };

  const handleToggleProperty = async (prop: AdminDbProperty) => {
    setBusyId(prop.id);
    const next = !prop.is_active;
    const { error } = await adminTogglePropertyActive(prop.id, next);
    setBusyId(null);
    if (error) {
      setBannerError(`No se pudo cambiar el estado: ${error}`);
      return;
    }
    setProperties((prev) =>
      prev.map((p) => (p.id === prop.id ? { ...p, is_active: next } : p))
    );
    await refreshProperties();
    flashSuccess(next ? 'Propiedad activada.' : 'Propiedad pausada del catálogo público.');
  };

  const handleScheduleChange = (
    dayOfWeek: number,
    patch: Partial<AgentScheduleRow>
  ) => {
    setScheduleRows((prev) =>
      prev.map((row) => (row.day_of_week === dayOfWeek ? { ...row, ...patch } : row))
    );
  };

  const handleSaveScheduleRow = async (row: AgentScheduleRow) => {
    if (row.is_active && row.end_time < row.start_time) {
      setBannerError(`La hora final de ${WEEKDAY_LABELS[row.day_of_week]} debe ser mayor o igual a la inicial.`);
      return;
    }
    setBusyId(`sched-${row.day_of_week}`);
    const { error } = await adminUpsertScheduleRow(row);
    setBusyId(null);
    if (error) {
      setBannerError(`No se pudo guardar ${WEEKDAY_LABELS[row.day_of_week]}: ${error}`);
      return;
    }
    flashSuccess(`Horario de ${WEEKDAY_LABELS[row.day_of_week]} actualizado.`);
  };

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockForm.block_date) {
      setBannerError('Selecciona la fecha a bloquear.');
      return;
    }
    setBusyId('add-block');
    const { error } = await adminAddBlockedSlot({
      block_date: blockForm.block_date,
      start_time: blockForm.full_day ? null : blockForm.start_time,
      reason: blockForm.reason,
    });
    setBusyId(null);
    if (error) {
      setBannerError(`No se pudo agregar el bloqueo: ${error}`);
      return;
    }
    setBlockForm({ block_date: '', full_day: true, start_time: '09:00', reason: '' });
    const refreshed = await adminFetchBlockedSlots();
    if (!refreshed.error) setBlockedSlots(refreshed.data);
    flashSuccess('Bloqueo agregado a la agenda.');
  };

  const filteredAppointments = appointments.filter(
    (a) => aptFilter === 'todas' || a.status === aptFilter
  );
  const filteredRequests = requests.filter(
    (r) => reqFilter === 'todas' || r.request_type === reqFilter
  );
  const activePropertiesCount = properties.filter((p) => p.is_active).length;
  const pendingSearchesCount = requests.filter(
    (r) => r.request_type === 'busqueda' && !r.is_approved
  ).length;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DFE2ED] bg-[#F8FAFC] p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DBE1FF] px-3 py-0.5 text-xs font-semibold text-[#0B3B6E]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Panel conectado a Supabase Auth
          </span>
          <h1 className="mt-2 font-display text-2xl font-bold text-[#0F172A]">
            Hola, {currentUser?.name}
          </h1>
          <p className="text-sm text-[#565E74]">{currentUser?.email}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C3C6D1] bg-white px-4 py-2 text-xs font-semibold text-[#0B3B6E] hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DFE2ED] bg-white px-4 py-2 text-xs font-semibold text-[#BA1A1A] hover:bg-red-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </button>
        </div>
      </div>

      {/* Feedback banners */}
      {bannerError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{bannerError}</span>
        </div>
      )}
      {bannerSuccess && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{bannerSuccess}</span>
        </div>
      )}

      {/* KPI cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#DFE2ED] bg-white p-5">
          <p className="text-xs font-medium text-[#565E74]">Citas registradas</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums text-[#0B3B6E]">
            {appointments.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#DFE2ED] bg-white p-5">
          <p className="text-xs font-medium text-[#565E74]">Búsquedas por aprobar</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums text-[#155EEF]">
            {pendingSearchesCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#DFE2ED] bg-white p-5">
          <p className="text-xs font-medium text-[#565E74]">Propiedades activas</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums text-[#0F172A]">
            {activePropertiesCount}{' '}
            <span className="text-sm font-normal text-[#565E74]">/ {properties.length}</span>
          </p>
        </div>
        <div className="rounded-xl border border-[#DFE2ED] bg-white p-5">
          <p className="text-xs font-medium text-[#565E74]">Bloqueos manuales</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums text-[#0F172A]">
            {blockedSlots.length}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-[#DFE2ED] pb-3">
        {[
          { id: 'citas' as AdminTab, label: `Citas (${appointments.length})`, icon: CalendarDays },
          { id: 'solicitudes' as AdminTab, label: `Solicitudes (${requests.length})`, icon: Inbox },
          { id: 'propiedades' as AdminTab, label: `Propiedades (${properties.length})`, icon: Building2 },
          { id: 'horarios' as AdminTab, label: 'Horarios y Bloqueos', icon: Clock },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${
                active ? 'bg-[#0B3B6E] text-white' : 'text-[#565E74] hover:bg-[#F8FAFC]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="mt-8 flex items-center justify-center gap-2 rounded-2xl border border-[#DFE2ED] bg-[#F8FAFC] p-12 text-sm text-[#565E74]">
          <Loader2 className="h-4 w-4 animate-spin text-[#155EEF]" />
          Cargando datos de Supabase...
        </div>
      ) : (
        <>
          {/* TAB 1: CITAS */}
          {tab === 'citas' && (
            <div className="mt-6">
              <div className="flex flex-wrap gap-2">
                {(['todas', 'confirmada', 'completada', 'cancelada'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setAptFilter(status)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize transition ${
                      aptFilter === status
                        ? 'border-[#155EEF] bg-[#DBE1FF]/60 text-[#0B3B6E]'
                        : 'border-[#DFE2ED] bg-white text-[#565E74] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-3">
                {filteredAppointments.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#C3C6D1] p-10 text-center text-sm text-[#565E74]">
                    No hay citas en esta categoría.
                  </div>
                ) : (
                  filteredAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[#DFE2ED] bg-white p-5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded border border-[#DFE2ED] bg-[#F8FAFC] px-2 py-0.5 font-mono text-xs font-medium text-[#0F172A]">
                            {apt.properties?.code || 'PROP'}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                              apt.status === 'confirmada'
                                ? 'bg-emerald-100 text-emerald-700'
                                : apt.status === 'cancelada'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-[#DBE1FF] text-[#0B3B6E]'
                            }`}
                          >
                            {apt.status}
                          </span>
                          <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs text-[#565E74]">
                            {apt.visit_type === 'virtual' ? 'Videollamada' : 'Presencial'}
                          </span>
                        </div>

                        <h3 className="mt-2 font-display text-base font-bold text-[#0F172A]">
                          {apt.properties?.title || 'Propiedad eliminada o sin título'}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#565E74]">
                          Cliente: <strong className="text-[#0F172A]">{apt.client_name}</strong> ·{' '}
                          <span className="font-mono">{apt.client_phone}</span>
                          {apt.client_email ? ` · ${apt.client_email}` : ''}
                        </p>
                        {apt.notes && (
                          <p className="mt-1.5 text-xs italic text-[#565E74]">"{apt.notes}"</p>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <div className="text-right font-mono text-xs">
                          <p className="font-semibold text-[#0B3B6E]">{apt.appointment_date}</p>
                          <p className="text-[#565E74]">{formatDbTime(apt.start_time)}</p>
                        </div>

                        <div className="flex flex-wrap justify-end gap-1.5">
                          <a
                            href={buildWhatsAppUrl(
                              `Hola ${apt.client_name}, te escribimos de Sierra Inmobiliaria sobre tu cita (${apt.appointment_date} ${formatDbTime(apt.start_time)}) para ${apt.properties?.code || 'la propiedad'}.`,
                              apt.client_phone
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#25D366]/15 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-[#25D366]/25"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WhatsApp
                          </a>
                          {apt.status !== 'confirmada' && (
                            <button
                              type="button"
                              disabled={busyId === apt.id}
                              onClick={() => handleAptStatus(apt.id, 'confirmada')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Confirmar
                            </button>
                          )}
                          {apt.status !== 'completada' && (
                            <button
                              type="button"
                              disabled={busyId === apt.id}
                              onClick={() => handleAptStatus(apt.id, 'completada')}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#DBE1FF]/60 px-2.5 py-1 text-xs font-semibold text-[#0B3B6E] hover:bg-[#DBE1FF] disabled:opacity-50"
                            >
                              Completada
                            </button>
                          )}
                          {apt.status !== 'cancelada' && (
                            <button
                              type="button"
                              disabled={busyId === apt.id}
                              onClick={() => handleAptStatus(apt.id, 'cancelada')}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancelar
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SOLICITUDES */}
          {tab === 'solicitudes' && (
            <div className="mt-6">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'todas' as const, label: 'Todas' },
                  { id: 'busqueda' as const, label: 'Búsquedas de compradores' },
                  { id: 'vender_alquilar' as const, label: 'Propietarios (Vender / Alquilar)' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setReqFilter(f.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      reqFilter === f.id
                        ? 'border-[#155EEF] bg-[#DBE1FF]/60 text-[#0B3B6E]'
                        : 'border-[#DFE2ED] bg-white text-[#565E74] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-3">
                {filteredRequests.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#C3C6D1] p-10 text-center text-sm text-[#565E74]">
                    No hay solicitudes registradas.
                  </div>
                ) : (
                  filteredRequests.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-xl border border-[#DFE2ED] bg-white p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#DBE1FF] px-2.5 py-0.5 text-xs font-semibold text-[#0B3B6E]">
                              {req.request_type === 'busqueda' ? 'Búsqueda' : 'Captación'} ·{' '}
                              {req.operation === 'alquiler' ? 'Alquiler' : 'Venta'} · {req.city}
                            </span>
                            {req.request_type === 'busqueda' && (
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  req.is_approved
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {req.is_approved ? 'Aprobada (pública)' : 'Pendiente de revisión'}
                              </span>
                            )}
                          </div>

                          <h3 className="mt-2 font-display text-base font-bold text-[#0F172A]">
                            {req.title}
                          </h3>
                          <p className="mt-1 text-sm text-[#565E74]">{req.description}</p>
                          <p className="mt-2 text-xs text-[#565E74]">
                            Contacto: <strong className="text-[#0F172A]">{req.client_name}</strong> ·{' '}
                            <span className="font-mono">{req.client_phone}</span>
                            {req.client_email ? ` · ${req.client_email}` : ''}
                            {req.budget_text ? ` · Presupuesto: ${req.budget_text}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-2">
                          <span className="font-mono text-[11px] text-[#565E74]">
                            {req.created_at?.slice(0, 10)}
                          </span>
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <a
                              href={buildWhatsAppUrl(
                                `Hola ${req.client_name}, recibimos tu solicitud "${req.title}" en Sierra Inmobiliaria.`,
                                req.client_phone
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#25D366]/15 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-[#25D366]/25"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              WhatsApp
                            </a>
                            {req.request_type === 'busqueda' && (
                              <button
                                type="button"
                                disabled={busyId === req.id}
                                onClick={() => handleToggleRequestApproval(req)}
                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                                  req.is_approved
                                    ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                {req.is_approved ? (
                                  <>
                                    <EyeOff className="h-3.5 w-3.5" />
                                    Ocultar
                                  </>
                                ) : (
                                  <>
                                    <Eye className="h-3.5 w-3.5" />
                                    Aprobar
                                  </>
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyId === req.id}
                              onClick={() => setConfirmDelete({ kind: 'request', id: req.id })}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Eliminar
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: PROPIEDADES */}
          {tab === 'propiedades' && (
            <div className="mt-6">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-[#565E74]">
                  Solo las propiedades activas aparecen en el catálogo público y permiten agendar citas reales.
                </p>
                <button
                  type="button"
                  onClick={() => setShowCreateProp((v) => !v)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#155EEF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#104BC2]"
                >
                  <Plus className="h-4 w-4" />
                  {showCreateProp ? 'Cancelar' : 'Nueva propiedad'}
                </button>
              </div>

              {showCreateProp && (
                <form
                  onSubmit={handleCreateProperty}
                  className="mt-4 rounded-2xl border border-[#DFE2ED] bg-[#F8FAFC] p-5"
                >
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    Publicar nueva propiedad en Supabase
                  </h3>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <input
                      required
                      placeholder="Código (ej. HN-201)"
                      value={propForm.code}
                      onChange={(e) => setPropForm({ ...propForm, code: e.target.value })}
                      className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 font-mono text-sm"
                    />
                    <input
                      required
                      placeholder="Título de la propiedad"
                      value={propForm.title}
                      onChange={(e) => setPropForm({ ...propForm, title: e.target.value })}
                      className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm sm:col-span-2"
                    />
                    <select
                      value={propForm.operation}
                      onChange={(e) =>
                        setPropForm({
                          ...propForm,
                          operation: e.target.value as 'venta' | 'alquiler',
                        })
                      }
                      className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
                    >
                      <option value="venta">Venta</option>
                      <option value="alquiler">Alquiler</option>
                    </select>

                    <select
                      value={propForm.property_type}
                      onChange={(e) =>
                        setPropForm({
                          ...propForm,
                          property_type: e.target.value as
                            | 'casa'
                            | 'apartamento'
                            | 'terreno'
                            | 'local'
                            | 'oficina'
                            | 'bodega',
                        })
                      }
                      className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
                    >
                      <option value="casa">Casa</option>
                      <option value="apartamento">Apartamento</option>
                      <option value="oficina">Oficina</option>
                      <option value="local">Local</option>
                      <option value="bodega">Bodega</option>
                      <option value="terreno">Terreno</option>
                    </select>
                    <input
                      required
                      placeholder="Ciudad (ej. Tegucigalpa)"
                      value={propForm.city}
                      onChange={(e) => setPropForm({ ...propForm, city: e.target.value })}
                      className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
                    />
                    <input
                      required
                      placeholder="Colonia / Zona"
                      value={propForm.zone}
                      onChange={(e) => setPropForm({ ...propForm, zone: e.target.value })}
                      className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm sm:col-span-2"
                    />

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Precio USD"
                      value={propForm.price_usd}
                      onChange={(e) => setPropForm({ ...propForm, price_usd: e.target.value })}
                      className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Precio HNL (opcional)"
                      value={propForm.price_hnl}
                      onChange={(e) => setPropForm({ ...propForm, price_hnl: e.target.value })}
                      className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Habitaciones"
                      value={propForm.bedrooms}
                      onChange={(e) => setPropForm({ ...propForm, bedrooms: e.target.value })}
                      className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      placeholder="Baños"
                      value={propForm.bathrooms}
                      onChange={(e) => setPropForm({ ...propForm, bathrooms: e.target.value })}
                      className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
                    />

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Área (m²)"
                      value={propForm.area_m2}
                      onChange={(e) => setPropForm({ ...propForm, area_m2: e.target.value })}
                      className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="url"
                      placeholder="URL de imagen (https://...)"
                      value={propForm.image_url}
                      onChange={(e) => setPropForm({ ...propForm, image_url: e.target.value })}
                      className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm sm:col-span-3"
                    />
                  </div>

                  <textarea
                    rows={2}
                    placeholder="Descripción de la propiedad..."
                    value={propForm.description}
                    onChange={(e) => setPropForm({ ...propForm, description: e.target.value })}
                    className="mt-3 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
                  />

                  <div className="mt-4 flex justify-end">
                    <button
                      type="submit"
                      disabled={creatingProp}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#0B3B6E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#082C54] disabled:opacity-60"
                    >
                      {creatingProp && <Loader2 className="h-4 w-4 animate-spin" />}
                      Guardar propiedad
                    </button>
                  </div>
                </form>
              )}

              <div className="mt-4 space-y-3">
                {properties.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#C3C6D1] p-10 text-center text-sm text-[#565E74]">
                    Aún no hay propiedades cargadas en la tabla `properties` de Supabase.
                  </div>
                ) : (
                  properties.map((prop) => (
                    <div
                      key={prop.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DFE2ED] bg-white p-4"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-[#DFE2ED]">
                          <SafeImage
                            src={prop.image_url || ''}
                            alt={prop.title}
                            fallbackLabel={prop.code}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded border border-[#DFE2ED] bg-[#F8FAFC] px-2 py-0.5 font-mono text-xs">
                              {prop.code}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                prop.is_active
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {prop.is_active ? 'Activa' : 'Pausada'}
                            </span>
                            <span className="text-xs capitalize text-[#565E74]">
                              {prop.operation} · {prop.property_type}
                            </span>
                          </div>
                          <h3 className="mt-1 truncate font-display text-sm font-bold text-[#0F172A]">
                            {prop.title}
                          </h3>
                          <p className="text-xs text-[#565E74]">
                            {prop.zone}, {prop.city}
                            {prop.price_usd ? ` · ${formatUSD(Number(prop.price_usd))} USD` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === prop.id}
                          onClick={() => handleToggleProperty(prop)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#C3C6D1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B3B6E] hover:bg-[#F8FAFC] disabled:opacity-50"
                        >
                          {prop.is_active ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              Pausar
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              Activar
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === prop.id}
                          onClick={() => setConfirmDelete({ kind: 'property', id: prop.id })}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Eliminar
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: HORARIOS Y BLOQUEOS */}
          {tab === 'horarios' && (
            <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
              {/* Weekly schedule */}
              <div className="rounded-2xl border border-[#DFE2ED] bg-white p-5">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0F172A]">
                  <Clock className="h-4 w-4 text-[#155EEF]" />
                  Horario semanal de atención
                </h3>
                <p className="mt-1 text-xs text-[#565E74]">
                  Configura los días hábiles, rango de atención e intervalo de cada bloque (America/Tegucigalpa).
                </p>

                <div className="mt-4 space-y-2.5">
                  {scheduleRows.map((row) => (
                    <div
                      key={row.day_of_week}
                      className="grid grid-cols-1 items-center gap-2 rounded-xl border border-[#DFE2ED] bg-[#F8FAFC] p-3 sm:grid-cols-[130px_1fr_auto]"
                    >
                      <label className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                        <input
                          type="checkbox"
                          checked={row.is_active}
                          onChange={(e) =>
                            handleScheduleChange(row.day_of_week, { is_active: e.target.checked })
                          }
                          className="h-4 w-4 rounded border-[#C3C6D1] accent-[#155EEF]"
                        />
                        {WEEKDAY_LABELS[row.day_of_week]}
                      </label>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="time"
                          disabled={!row.is_active}
                          value={row.start_time}
                          onChange={(e) =>
                            handleScheduleChange(row.day_of_week, { start_time: e.target.value })
                          }
                          className="rounded-lg border border-[#C3C6D1] bg-white px-2.5 py-1.5 font-mono text-xs disabled:opacity-40"
                        />
                        <span className="text-xs text-[#565E74]">a</span>
                        <input
                          type="time"
                          disabled={!row.is_active}
                          value={row.end_time}
                          onChange={(e) =>
                            handleScheduleChange(row.day_of_week, { end_time: e.target.value })
                          }
                          className="rounded-lg border border-[#C3C6D1] bg-white px-2.5 py-1.5 font-mono text-xs disabled:opacity-40"
                        />
                        <select
                          disabled={!row.is_active}
                          value={row.slot_interval_minutes}
                          onChange={(e) =>
                            handleScheduleChange(row.day_of_week, {
                              slot_interval_minutes: Number(e.target.value),
                            })
                          }
                          className="rounded-lg border border-[#C3C6D1] bg-white px-2 py-1.5 text-xs disabled:opacity-40"
                        >
                          <option value={30}>30 min</option>
                          <option value={45}>45 min</option>
                          <option value={60}>60 min</option>
                          <option value={90}>90 min</option>
                          <option value={120}>120 min</option>
                        </select>
                      </div>

                      <button
                        type="button"
                        disabled={busyId === `sched-${row.day_of_week}`}
                        onClick={() => handleSaveScheduleRow(row)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0B3B6E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#082C54] disabled:opacity-50"
                      >
                        <Save className="h-3.5 w-3.5" />
                        Guardar
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Manual blocks */}
              <div className="space-y-4">
                <form
                  onSubmit={handleAddBlock}
                  className="rounded-2xl border border-[#DFE2ED] bg-[#F8FAFC] p-5"
                >
                  <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0F172A]">
                    <CalendarOff className="h-4 w-4 text-[#155EEF]" />
                    Bloquear fecha u horario
                  </h3>
                  <div className="mt-4 space-y-3">
                    <label className="block">
                      <span className="text-xs font-semibold text-[#0F172A]">Fecha</span>
                      <input
                        required
                        type="date"
                        value={blockForm.block_date}
                        onChange={(e) =>
                          setBlockForm({ ...blockForm, block_date: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
                      />
                    </label>

                    <label className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                      <input
                        type="checkbox"
                        checked={blockForm.full_day}
                        onChange={(e) =>
                          setBlockForm({ ...blockForm, full_day: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-[#C3C6D1] accent-[#155EEF]"
                      />
                      Bloquear día completo
                    </label>

                    {!blockForm.full_day && (
                      <label className="block">
                        <span className="text-xs font-semibold text-[#0F172A]">Hora específica</span>
                        <input
                          required
                          type="time"
                          value={blockForm.start_time}
                          onChange={(e) =>
                            setBlockForm({ ...blockForm, start_time: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 font-mono text-sm"
                        />
                      </label>
                    )}

                    <label className="block">
                      <span className="text-xs font-semibold text-[#0F172A]">Motivo (opcional)</span>
                      <input
                        type="text"
                        placeholder="Ej. Feriado, cita externa, vacaciones"
                        value={blockForm.reason}
                        onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={busyId === 'add-block'}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#155EEF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#104BC2] disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" />
                      Agregar bloqueo
                    </button>
                  </div>
                </form>

                <div className="rounded-2xl border border-[#DFE2ED] bg-white p-5">
                  <h4 className="font-display text-sm font-bold text-[#0F172A]">
                    Bloqueos activos ({blockedSlots.length})
                  </h4>
                  <div className="mt-3 space-y-2">
                    {blockedSlots.length === 0 ? (
                      <p className="text-xs text-[#565E74]">No hay bloqueos manuales registrados.</p>
                    ) : (
                      blockedSlots.map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#DFE2ED] bg-[#F8FAFC] px-3 py-2 text-xs"
                        >
                          <div>
                            <p className="font-mono font-semibold text-[#0B3B6E]">
                              {b.block_date} · {formatDbTime(b.start_time)}
                            </p>
                            {b.reason && <p className="text-[#565E74]">{b.reason}</p>}
                          </div>
                          <button
                            type="button"
                            disabled={busyId === b.id}
                            onClick={() => setConfirmDelete({ kind: 'block', id: b.id })}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
                            aria-label="Eliminar bloqueo"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Inline confirmation modal (no window.confirm) */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-[#0F172A]">Confirmar eliminación</h3>
            <p className="mt-2 text-sm text-[#565E74]">
              Esta acción no se puede deshacer en Supabase. ¿Deseas continuar?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-lg border border-[#DFE2ED] px-4 py-2 text-xs font-semibold text-[#565E74] hover:bg-[#F8FAFC]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirmed}
                className="rounded-lg bg-[#BA1A1A] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
              >
                Eliminar definitivamente
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Loader2,
  MapPin,
  MessageCircle,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AGENT_CONFIG, isSupabaseConfigured } from '../lib/supabase';
import {
  DEFAULT_ACTIVE_WEEKDAYS,
  DEFAULT_SCHEDULE_MAP,
  fetchAgentSchedule,
  fetchUnavailableSlots,
  generateSlotsForSchedule,
  insertAppointment,
  subscribeToCalendarSync,
} from '../lib/supabaseService';
import { AgentScheduleRow } from '../types';
import {
  addCalendarDays,
  APPOINTMENT_DURATION_MINUTES,
  buildGoogleCalendarUrl,
  formatDateISO,
  formatDateLabelHN,
  getDaysInMonth,
  getFirstWeekdayMondayIndex,
  getHondurasNow,
  getMonthNameES,
  getWeekdayForDateISO,
  isDateWithinBookingWindow,
  isSlotTooSoonToday,
  isValidHondurasPhone,
  MAX_BOOKING_DAYS_AHEAD,
  normalizeHondurasPhone,
  normalizeSlotKey,
  parseDateISO,
  validateHondurasDateAndTime,
} from '../lib/timezone';
import { buildWhatsAppUrl, formatHNL, formatUSD } from '../utils/format';
import { SafeImage } from './SafeImage';

function findInitialAvailableDateISO(
  activeWeekdays: Set<number>,
  scheduleMap: Map<number, AgentScheduleRow>
): string {
  const now = getHondurasNow();
  for (let offset = 0; offset <= MAX_BOOKING_DAYS_AHEAD; offset++) {
    const candidate = addCalendarDays(now.dateISO, offset);
    const weekday = getWeekdayForDateISO(candidate);
    if (!activeWeekdays.has(weekday)) continue;
    const daySlots = generateSlotsForSchedule(scheduleMap.get(weekday));
    const hasOpenTime = daySlots.some((slot) => !isSlotTooSoonToday(candidate, slot, now));
    if (hasOpenTime) return candidate;
  }
  return now.dateISO;
}

export const ScheduleModal: React.FC = () => {
  const {
    scheduleProperty,
    closeScheduleModal,
    exchangeRate,
    getAgentById,
    appointments,
    addAppointment,
    currentUser,
  } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [activeWeekdays, setActiveWeekdays] = useState<Set<number>>(
    () => new Set(DEFAULT_ACTIVE_WEEKDAYS)
  );
  const [scheduleMap, setScheduleMap] = useState<Map<number, AgentScheduleRow>>(
    () => new Map(DEFAULT_SCHEDULE_MAP)
  );
  const [viewYear, setViewYear] = useState(() => getHondurasNow().year);
  const [viewMonth, setViewMonth] = useState(() => getHondurasNow().month); // 1-12
  const [selectedDateISO, setSelectedDateISO] = useState(() =>
    findInitialAvailableDateISO(DEFAULT_ACTIVE_WEEKDAYS, DEFAULT_SCHEDULE_MAP)
  );
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [modality, setModality] = useState<'Presencial' | 'Videollamada'>('Presencial');
  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [notes, setNotes] = useState('');

  const [remoteUnavailableKeys, setRemoteUnavailableKeys] = useState<Set<string>>(new Set());
  const [fullDayBlockedDates, setFullDayBlockedDates] = useState<Set<string>>(new Set());
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [conflictAlert, setConflictAlert] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [confirmedDetails, setConfirmedDetails] = useState<{
    dateISO: string;
    dateLabel: string;
    timeSlot: string;
    modality: 'Presencial' | 'Videollamada';
    clientName: string;
    clientPhone: string;
  } | null>(null);

  const hnNow = getHondurasNow();
  const minDateISO = hnNow.dateISO;
  const maxDateISO = addCalendarDays(hnNow.dateISO, MAX_BOOKING_DAYS_AHEAD);
  const minMonthParts = parseDateISO(minDateISO);
  const maxMonthParts = parseDateISO(maxDateISO);

  // Initialize modal state and load remote `agent_schedule` when opened
  useEffect(() => {
    if (!scheduleProperty) return;

    let cancelled = false;
    setStep(1);
    setName(currentUser?.name || '');
    setPhone(currentUser?.phone || '');
    setEmail(currentUser?.email || '');
    setNotes('');
    setFormError(null);
    setConflictAlert(null);
    setPhoneError(null);
    setConfirmedDetails(null);
    setSelectedSlot('');
    setFullDayBlockedDates(new Set());

    const initDate = findInitialAvailableDateISO(DEFAULT_ACTIVE_WEEKDAYS, DEFAULT_SCHEDULE_MAP);
    const parsed = parseDateISO(initDate);
    setSelectedDateISO(initDate);
    setViewYear(parsed.year);
    setViewMonth(parsed.month);

    if (isSupabaseConfigured) {
      fetchAgentSchedule().then((config) => {
        if (cancelled) return;
        setActiveWeekdays(config.activeWeekdays);
        setScheduleMap(config.rowsByWeekday);
        const preferred = findInitialAvailableDateISO(config.activeWeekdays, config.rowsByWeekday);
        const p = parseDateISO(preferred);
        setSelectedDateISO(preferred);
        setViewYear(p.year);
        setViewMonth(p.month);
      });
    } else {
      setActiveWeekdays(new Set(DEFAULT_ACTIVE_WEEKDAYS));
      setScheduleMap(new Map(DEFAULT_SCHEDULE_MAP));
    }

    return () => {
      cancelled = true;
    };
  }, [scheduleProperty, currentUser]);

  // Reload unavailable slots via RPC (`get_unavailable_slots`)
  const loadUnavailableSlots = useCallback(async (targetISO: string) => {
    if (!isSupabaseConfigured) {
      setRemoteUnavailableKeys(new Set());
      setSlotsError(null);
      return;
    }

    setLoadingSlots(true);
    setSlotsError(null);
    const { data, error } = await fetchUnavailableSlots(targetISO);
    setLoadingSlots(false);

    if (error || !data) {
      setSlotsError('No se pudo actualizar la disponibilidad en tiempo real. Intenta nuevamente.');
      return;
    }

    setRemoteUnavailableKeys(data.unavailableSlotKeys);
    setFullDayBlockedDates((prev) => {
      const next = new Set(prev);
      if (data.isFullDay) next.add(targetISO);
      else next.delete(targetISO);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!scheduleProperty || !selectedDateISO) return;
    loadUnavailableSlots(selectedDateISO);
  }, [scheduleProperty, selectedDateISO, loadUnavailableSlots]);

  // Realtime subscription to `calendar-sync` on INSERT of `calendar_sync_events` + window focus refresh
  useEffect(() => {
    if (!scheduleProperty || !isSupabaseConfigured || !selectedDateISO) return;

    const unsubscribe = subscribeToCalendarSync(selectedDateISO, () => {
      loadUnavailableSlots(selectedDateISO);
    });

    const handleFocus = () => {
      loadUnavailableSlots(selectedDateISO);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadUnavailableSlots(selectedDateISO);
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      unsubscribe();
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [scheduleProperty, selectedDateISO, loadUnavailableSlots]);

  const isSelectedFullDayBlocked = fullDayBlockedDates.has(selectedDateISO);

  const unavailableSlotKeys = useMemo(() => {
    if (isSupabaseConfigured) {
      return remoteUnavailableKeys;
    }
    const { day } = parseDateISO(selectedDateISO);
    const demoBusy = new Set<string>(
      (day % 2 === 0 ? ['10:30 AM', '01:30 PM'] : ['12:00 PM']).map(normalizeSlotKey)
    );
    appointments
      .filter((a) => a.dateISO === selectedDateISO && a.status !== 'Cancelada')
      .forEach((a) => demoBusy.add(normalizeSlotKey(a.timeSlot)));
    return demoBusy;
  }, [remoteUnavailableKeys, appointments, selectedDateISO]);

  // Compute slot availability combining dynamic agent_schedule + RPC/demo busy slots + 2h advance rule for today
  const slotStates = useMemo(() => {
    const now = getHondurasNow();
    const weekday = getWeekdayForDateISO(selectedDateISO);
    const daySlots = generateSlotsForSchedule(scheduleMap.get(weekday));
    const dateAllowed =
      isDateWithinBookingWindow(selectedDateISO, now).allowed &&
      activeWeekdays.has(weekday) &&
      !isSelectedFullDayBlocked;

    return daySlots.map((slot) => {
      const key = normalizeSlotKey(slot);
      const isBusy = unavailableSlotKeys.has(key);
      const isTooSoon = isSlotTooSoonToday(selectedDateISO, slot, now);
      const disabled = !dateAllowed || isBusy || isTooSoon;
      const reason = !dateAllowed
        ? isSelectedFullDayBlocked
          ? 'Bloqueado'
          : 'No disponible'
        : isBusy
        ? 'Ocupado'
        : isTooSoon
        ? '< 2 h'
        : null;
      return { slot, key, disabled, reason };
    });
  }, [selectedDateISO, unavailableSlotKeys, activeWeekdays, scheduleMap, isSelectedFullDayBlocked]);

  // Keep selected slot valid if availability updates (e.g. Realtime or focus reload)
  useEffect(() => {
    if (!scheduleProperty) return;
    const current = slotStates.find((s) => s.slot === selectedSlot);
    if (selectedSlot && current && !current.disabled) return;
    const firstOpen = slotStates.find((s) => !s.disabled);
    setSelectedSlot(firstOpen ? firstOpen.slot : '');
  }, [scheduleProperty, slotStates, selectedSlot]);

  if (!scheduleProperty) return null;

  const agent = getAgentById(scheduleProperty.agentId);
  const agentDisplayName = isSupabaseConfigured ? AGENT_CONFIG.name : agent.name;
  const dateLabel = formatDateLabelHN(selectedDateISO);
  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDayMon = getFirstWeekdayMondayIndex(viewYear, viewMonth);

  const canGoPrevMonth =
    viewYear > minMonthParts.year ||
    (viewYear === minMonthParts.year && viewMonth > minMonthParts.month);
  const canGoNextMonth =
    viewYear < maxMonthParts.year ||
    (viewYear === maxMonthParts.year && viewMonth < maxMonthParts.month);

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return;
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNextMonth) return;
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setConflictAlert(null);
    setPhoneError(null);

    if (!name.trim() || !email.trim()) {
      setFormError('Por favor completa tu nombre y correo electrónico.');
      return;
    }

    if (!isValidHondurasPhone(phone)) {
      setPhoneError('Ingresa un teléfono válido de Honduras: +504 seguido de 8 dígitos (ej. +504 9845-1200).');
      return;
    }

    const timeCheck = validateHondurasDateAndTime({
      dateISO: selectedDateISO,
      slot: selectedSlot,
      activeWeekdays,
      fullDayBlocked: isSelectedFullDayBlocked,
    });

    if (!timeCheck.valid) {
      setConflictAlert(timeCheck.message || 'El horario seleccionado ya no está disponible.');
      setStep(1);
      await loadUnavailableSlots(selectedDateISO);
      return;
    }

    const formattedPhone = normalizeHondurasPhone(phone);
    setSubmitting(true);

    const remoteResult = await insertAppointment({
      propertyId: scheduleProperty.id,
      clientName: name.trim(),
      clientPhone: formattedPhone,
      clientEmail: email.trim() || undefined,
      visitType: modality === 'Videollamada' ? 'virtual' : 'presencial',
      appointmentDate: selectedDateISO,
      startTime: selectedSlot,
      notes: notes.trim(),
    });

    setSubmitting(false);

    if (!remoteResult.ok) {
      if (remoteResult.conflict) {
        setConflictAlert(
          remoteResult.errorMessage ||
            'Este horario acaba de ser ocupado. Actualizamos los horarios disponibles.'
        );
        setSelectedSlot('');
        setStep(1);
        await loadUnavailableSlots(selectedDateISO);
        return;
      }
      setFormError(
        remoteResult.errorMessage || 'No fue posible agendar tu visita. Intenta nuevamente.'
      );
      return;
    }

    if (!isSupabaseConfigured) {
      addAppointment({
        propertyId: scheduleProperty.id,
        propertyCode: scheduleProperty.code,
        propertyTitle: scheduleProperty.title,
        agentId: agent.id,
        clientName: name.trim(),
        clientPhone: formattedPhone,
        clientEmail: email.trim(),
        clientUserId: currentUser?.id,
        dateISO: selectedDateISO,
        dateLabel,
        timeSlot: selectedSlot,
        modality,
        notes: notes.trim(),
      });
    }

    setConfirmedDetails({
      dateISO: selectedDateISO,
      dateLabel,
      timeSlot: selectedSlot,
      modality,
      clientName: name.trim(),
      clientPhone: formattedPhone,
    });
    setStep(3);
  };

  const resetAndClose = () => {
    setStep(1);
    setNotes('');
    setFormError(null);
    setConflictAlert(null);
    setPhoneError(null);
    setSubmitting(false);
    closeScheduleModal();
  };

  const confirmationWhatsAppUrl = confirmedDetails
    ? buildWhatsAppUrl(
        `Hola ${agentDisplayName}, acabo de agendar una visita ${confirmedDetails.modality.toLowerCase()} para la propiedad ${scheduleProperty.code} (${scheduleProperty.title}) el ${confirmedDetails.dateLabel} a las ${confirmedDetails.timeSlot} (hora de Honduras). Mi nombre es ${confirmedDetails.clientName} (${confirmedDetails.clientPhone}).`,
        AGENT_CONFIG.whatsapp
      )
    : '#';

  const googleCalendarUrl = confirmedDetails
    ? buildGoogleCalendarUrl({
        title: `Visita ${scheduleProperty.code}: ${scheduleProperty.title}`,
        dateISO: confirmedDetails.dateISO,
        timeSlot: confirmedDetails.timeSlot,
        durationMinutes: APPOINTMENT_DURATION_MINUTES,
        details: `Modalidad: ${confirmedDetails.modality}\nPropiedad: ${scheduleProperty.title} (${scheduleProperty.code})\nAsesor: ${agentDisplayName}\nCliente: ${confirmedDetails.clientName} (${confirmedDetails.clientPhone})\nPortal: ${AGENT_CONFIG.siteUrl}`,
        location:
          confirmedDetails.modality === 'Videollamada'
            ? 'Videollamada (link enviado por asesor)'
            : scheduleProperty.address,
      })
    : '#';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={resetAndClose}
    >
      <div
        className="grid max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl md:grid-cols-[310px_1fr]"
        onClick={(e) => e.stopPropagation()}
      >
        <aside className="flex flex-col justify-between border-b border-[#DFE2ED] bg-[#F8FAFC] p-6 md:border-b-0 md:border-r">
          <div>
            <div className="overflow-hidden rounded-xl border border-[#DFE2ED]">
              <SafeImage
                src={scheduleProperty.images[0]}
                alt={scheduleProperty.title}
                fallbackLabel={scheduleProperty.code}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>

            <span className="mt-4 inline-block rounded-md border border-[#DFE2ED] bg-white px-2.5 py-0.5 font-mono text-xs font-medium text-[#0F172A]">
              {scheduleProperty.code}
            </span>

            <h3 className="mt-2 font-display text-lg font-bold text-[#0F172A]">
              {scheduleProperty.title}
            </h3>

            <p className="mt-1 flex items-center gap-1 text-xs text-[#565E74]">
              <MapPin className="h-3.5 w-3.5 text-[#155EEF]" />
              {scheduleProperty.neighborhood}, {scheduleProperty.city}
            </p>

            <div className="mt-2 font-display text-base font-bold tabular-nums text-[#0B3B6E]">
              {formatUSD(scheduleProperty.priceUSD)} USD
              <span className="ml-1.5 font-mono text-xs font-normal text-[#565E74]">
                · {formatHNL(scheduleProperty.priceUSD, exchangeRate)}
              </span>
            </div>

            <div className="mt-5 flex items-center gap-3 border-t border-[#DFE2ED] pt-4">
              <SafeImage
                src={agent.avatar || ''}
                alt={agentDisplayName}
                className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white"
              />
              <div>
                <p className="font-display text-sm font-semibold text-[#0F172A]">
                  {agentDisplayName}
                </p>
                <p className="text-xs text-[#565E74]">{agent.title}</p>
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-2 border-t border-[#DFE2ED] pt-4 text-xs text-[#565E74]">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#DBE1FF] px-3 py-1 font-medium text-[#0B3B6E]">
              <Clock className="h-3.5 w-3.5" />
              {APPOINTMENT_DURATION_MINUTES} min · Presencial o Videollamada
            </div>
            <p className="flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5" />
              Hora de Honduras (America/Tegucigalpa)
            </p>
          </div>
        </aside>

        <section className="flex flex-col p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {[
                { n: 1, label: '1. Fecha y hora' },
                { n: 2, label: '2. Tus datos' },
                { n: 3, label: '3. Confirmación' },
              ].map((s) => (
                <span
                  key={s.n}
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                    step === s.n
                      ? 'bg-[#155EEF] text-white'
                      : 'bg-[#F1F5F9] text-[#565E74]'
                  }`}
                >
                  {s.label}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={resetAndClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DFE2ED] text-[#0F172A] hover:bg-[#F8FAFC]"
              aria-label="Cerrar calendario"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {conflictAlert && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>{conflictAlert}</p>
            </div>
          )}

          {step === 1 && (
            <div className="mt-5 flex flex-1 flex-col">
              <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                Selecciona fecha y horario
              </h2>
              <p className="mt-1 text-sm text-[#565E74]">
                Próximos 30 días disponibles (mínimo 2 horas de anticipación para citas de hoy).
              </p>

              <div className="mt-5 grid gap-5 sm:grid-cols-[1fr_220px]">
                <div className="rounded-xl border border-[#DFE2ED] p-4">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      disabled={!canGoPrevMonth}
                      onClick={handlePrevMonth}
                      className="rounded-lg p-1 text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-30"
                      aria-label="Mes anterior"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="font-display text-sm font-bold text-[#0F172A]">
                      {getMonthNameES(viewMonth)} {viewYear}
                    </span>
                    <button
                      type="button"
                      disabled={!canGoNextMonth}
                      onClick={handleNextMonth}
                      className="rounded-lg p-1 text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-30"
                      aria-label="Mes siguiente"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#565E74]">
                    {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map((d) => (
                      <div key={d} className="py-1">
                        {d}
                      </div>
                    ))}
                  </div>

                  <div className="mt-1 grid grid-cols-7 gap-1 text-center text-sm">
                    {Array.from({ length: firstDayMon }).map((_, idx) => (
                      <div key={`empty-${idx}`} />
                    ))}
                    {Array.from({ length: daysInMonth }).map((_, idx) => {
                      const day = idx + 1;
                      const cellISO = formatDateISO(viewYear, viewMonth, day);
                      const inWindow = isDateWithinBookingWindow(cellISO, hnNow).allowed;
                      const isActiveWeekday = activeWeekdays.has(getWeekdayForDateISO(cellISO));
                      const isFullDay = fullDayBlockedDates.has(cellISO);
                      const disabled = !inWindow || !isActiveWeekday || isFullDay;
                      const isSelected = cellISO === selectedDateISO;

                      return (
                        <button
                          key={cellISO}
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            setConflictAlert(null);
                            setSelectedDateISO(cellISO);
                          }}
                          title={
                            isFullDay
                              ? 'Día completo bloqueado'
                              : !isActiveWeekday
                              ? 'Día no laboral'
                              : !inWindow
                              ? 'Fuera de la ventana de 30 días'
                              : formatDateLabelHN(cellISO)
                          }
                          className={`mx-auto flex h-9 w-9 items-center justify-center rounded-lg text-xs font-medium transition ${
                            isSelected
                              ? 'bg-[#155EEF] font-bold text-white shadow-sm'
                              : disabled
                              ? 'cursor-not-allowed text-slate-300 line-through'
                              : 'text-[#0F172A] hover:bg-[#DBE1FF]'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#565E74]">
                      Horarios · {dateLabel}
                    </p>
                    {loadingSlots && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#155EEF]" />
                    )}
                  </div>

                  {slotsError && (
                    <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-[11px] text-red-700">
                      {slotsError}
                    </p>
                  )}

                  {isSelectedFullDayBlocked ? (
                    <div className="mt-3 rounded-xl border border-[#DFE2ED] bg-[#F8FAFC] p-4 text-xs text-[#565E74]">
                      Este día está bloqueado por completo en la agenda del asesor. Elige otra fecha disponible.
                    </div>
                  ) : (
                    <div className="mt-2.5 space-y-2">
                      {slotStates.map(({ slot, disabled, reason }) => {
                        const active = selectedSlot === slot && !disabled;
                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={disabled || loadingSlots}
                            onClick={() => {
                              setConflictAlert(null);
                              setSelectedSlot(slot);
                            }}
                            className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 font-mono text-xs transition ${
                              active
                                ? 'border-[#155EEF] bg-[#DBE1FF]/55 font-semibold text-[#0B3B6E]'
                                : disabled
                                ? 'cursor-not-allowed border-[#DFE2ED] bg-[#F8FAFC] text-slate-400'
                                : 'border-[#DFE2ED] bg-white text-[#0F172A] hover:border-[#155EEF]'
                            }`}
                          >
                            <span>{slot}</span>
                            {reason ? (
                              <span className="rounded bg-[#E2E8F0] px-2 py-0.5 font-display text-[10px] font-semibold text-[#0F172A]">
                                {reason}
                              </span>
                            ) : active ? (
                              <CheckCircle2 className="h-4 w-4 text-[#0B3B6E]" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  disabled={!selectedSlot || isSelectedFullDayBlocked || loadingSlots}
                  onClick={() => {
                    setConflictAlert(null);
                    setStep(2);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0B3B6E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#082C54] disabled:opacity-40"
                >
                  Continuar con mis datos
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={handleConfirm} className="mt-5 flex flex-1 flex-col">
              <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                Completa tus datos
              </h2>
              <p className="mt-1 text-sm text-[#565E74]">
                Visita seleccionada: <strong>{dateLabel}</strong> a las{' '}
                <strong>{selectedSlot}</strong> (UTC-6).
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setModality('Presencial')}
                  className={`rounded-lg border p-3 text-left text-xs font-semibold transition ${
                    modality === 'Presencial'
                      ? 'border-[#155EEF] bg-[#DBE1FF]/45 text-[#0B3B6E]'
                      : 'border-[#DFE2ED] text-[#565E74]'
                  }`}
                >
                  Visita Presencial en sitio
                </button>
                <button
                  type="button"
                  onClick={() => setModality('Videollamada')}
                  className={`rounded-lg border p-3 text-left text-xs font-semibold transition ${
                    modality === 'Videollamada'
                      ? 'border-[#155EEF] bg-[#DBE1FF]/45 text-[#0B3B6E]'
                      : 'border-[#DFE2ED] text-[#565E74]'
                  }`}
                >
                  Videollamada (Zoom / Meet)
                </button>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-[#0F172A]">Nombre completo</span>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. María Fernanda Paz"
                    className="mt-1 w-full rounded-lg border border-[#C3C6D1] px-3 py-2 text-sm outline-none focus:border-[#155EEF]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#0F172A]">
                    WhatsApp HN (+504 y 8 dígitos)
                  </span>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (phoneError) setPhoneError(null);
                    }}
                    placeholder="+504 9845-1200"
                    className={`mt-1 w-full rounded-lg border px-3 py-2 font-mono text-sm outline-none focus:border-[#155EEF] ${
                      phoneError ? 'border-[#BA1A1A]' : 'border-[#C3C6D1]'
                    }`}
                  />
                  {phoneError && (
                    <span className="mt-1 block text-[11px] font-medium text-[#BA1A1A]">
                      {phoneError}
                    </span>
                  )}
                </label>
              </div>

              <label className="mt-4 block">
                <span className="text-xs font-semibold text-[#0F172A]">Correo electrónico</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  className="mt-1 w-full rounded-lg border border-[#C3C6D1] px-3 py-2 text-sm outline-none focus:border-[#155EEF]"
                />
              </label>

              <label className="mt-4 block">
                <span className="text-xs font-semibold text-[#0F172A]">Notas (opcional)</span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="¿Deseas consultar opciones de financiamiento o detalles adicionales?"
                  className="mt-1 w-full rounded-lg border border-[#C3C6D1] px-3 py-2 text-sm outline-none focus:border-[#155EEF]"
                />
              </label>

              {formError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="mt-6 flex items-center justify-between">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DFE2ED] px-4 py-2 text-sm font-medium text-[#565E74] hover:bg-[#F8FAFC] disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Volver
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0B3B6E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#082C54] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Confirmando...' : 'Confirmar cita'}
                </button>
              </div>
            </form>
          )}

          {step === 3 && confirmedDetails && (
            <div className="mt-6 flex flex-1 flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CalendarCheck2 className="h-8 w-8" />
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold text-[#0F172A]">
                ¡Cita agendada con éxito!
              </h2>
              <p className="mt-2 max-w-md text-sm text-[#565E74]">
                Registramos tu solicitud para <strong>{scheduleProperty.title}</strong> (
                {scheduleProperty.code}) el <strong>{confirmedDetails.dateLabel}</strong> a las{' '}
                <strong>{confirmedDetails.timeSlot}</strong> ({confirmedDetails.modality}) con{' '}
                <strong>{agentDisplayName}</strong>.
              </p>

              <div className="mt-6 flex w-full max-w-md flex-col gap-2.5 sm:flex-row">
                <a
                  href={confirmationWhatsAppUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#25D366] px-4 py-3 text-sm font-semibold text-[#002109] transition hover:brightness-95"
                >
                  <MessageCircle className="h-4 w-4" />
                  Confirmar por WhatsApp
                </a>
                <a
                  href={googleCalendarUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#C3C6D1] bg-white px-4 py-3 text-sm font-semibold text-[#0B3B6E] transition hover:bg-[#F8FAFC]"
                >
                  <CalendarPlus className="h-4 w-4 text-[#155EEF]" />
                  Agregar a Google Calendar
                </a>
              </div>

              <div className="mt-5 rounded-xl border border-[#DFE2ED] bg-[#F8FAFC] px-5 py-3 text-xs text-[#565E74]">
                {isSupabaseConfigured
                  ? 'Tu horario quedó reservado de forma segura en la agenda del asesor (UTC-6).'
                  : 'Modo demo local activo: la cita quedó registrada en el panel de agenda.'}
              </div>

              <button
                type="button"
                onClick={resetAndClose}
                className="mt-5 rounded-lg bg-[#0B3B6E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#082C54]"
              >
                Listo, volver al portal
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

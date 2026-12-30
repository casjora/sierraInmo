import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CITIES } from '../data/properties';
import { AGENT_CONFIG, isSupabaseConfigured } from '../lib/supabase';
import {
  fetchPublicSearchRequests,
  insertPropertyRequest,
  operationToDb,
} from '../lib/supabaseService';
import { isValidHondurasPhone, normalizeHondurasPhone } from '../lib/timezone';
import { BuyerRequest, PropertyCategory, TransactionType } from '../types';
import { buildWhatsAppUrl, formatUSD } from '../utils/format';

export const SearchesPage: React.FC = () => {
  const { requests: demoRequests, addBuyerRequest } = useApp();
  const [selected, setSelected] = useState<BuyerRequest | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [publicRequests, setPublicRequests] = useState<BuyerRequest[]>(demoRequests);
  const [loadingList, setLoadingList] = useState(isSupabaseConfigured);
  const [listError, setListError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: '',
    transaction: 'Venta' as TransactionType,
    category: 'Casa' as PropertyCategory,
    city: 'Tegucigalpa',
    budgetUSD: '',
    description: '',
    clientName: '',
    clientPhone: '',
    clientEmail: '',
  });

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setPublicRequests(demoRequests);
      setLoadingList(false);
      return;
    }

    let cancelled = false;
    setLoadingList(true);
    setListError(null);

    fetchPublicSearchRequests().then(({ data, error }) => {
      if (cancelled) return;
      setLoadingList(false);
      if (error || !data) {
        setListError('No se pudieron cargar las búsquedas aprobadas en este momento.');
        setPublicRequests([]);
        return;
      }
      setPublicRequests(data);
    });

    return () => {
      cancelled = true;
    };
  }, [demoRequests]);

  const closeCreateModal = () => {
    setCreateOpen(false);
    setSubmittedSuccess(false);
    setFormError(null);
    setPhoneError(null);
    setSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setPhoneError(null);

    if (!isValidHondurasPhone(form.clientPhone)) {
      setPhoneError('Usa el formato +504 seguido de 8 dígitos (ej. +504 9845-1200).');
      return;
    }

    const formattedPhone = normalizeHondurasPhone(form.clientPhone);
    const budgetUSD = Number(form.budgetUSD) || 0;

    setSubmitting(true);
    const result = await insertPropertyRequest({
      requestType: 'busqueda',
      title: form.title.trim(),
      description: form.description.trim(),
      city: form.city,
      operation: operationToDb(form.transaction),
      budgetText:
        budgetUSD > 0
          ? `$${budgetUSD.toLocaleString('en-US')} USD${form.transaction === 'Alquiler' ? '/mes' : ''}`
          : undefined,
      clientName: form.clientName.trim(),
      clientPhone: formattedPhone,
      clientEmail: form.clientEmail.trim() || undefined,
    });
    setSubmitting(false);

    if (!result.ok) {
      setFormError(result.errorMessage || 'No fue posible guardar tu búsqueda. Intenta de nuevo.');
      return;
    }

    if (!isSupabaseConfigured) {
      addBuyerRequest({
        title: form.title.trim(),
        transaction: form.transaction,
        category: form.category,
        city: form.city,
        budgetUSD,
        description: form.description.trim(),
        clientName: form.clientName.trim(),
        clientPhone: formattedPhone,
        clientEmail: form.clientEmail.trim() || undefined,
      });
    }

    setForm({
      title: '',
      transaction: 'Venta',
      category: 'Casa',
      city: 'Tegucigalpa',
      budgetUSD: '',
      description: '',
      clientName: '',
      clientPhone: '',
      clientEmail: '',
    });
    setSubmittedSuccess(true);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      <p className="text-xs font-medium text-[#565E74]">
        <Link to="/" className="hover:text-[#0B3B6E]">
          Inicio
        </Link>{' '}
        / <span className="font-semibold text-[#0B3B6E]">Solicitudes</span>
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-b border-[#DFE2ED] pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DBE1FF] text-[#0B3B6E]">
              <Search className="h-5 w-5" />
            </div>
            <h1 className="font-display text-3xl font-bold text-[#0F172A]">
              Publica tu Búsqueda
            </h1>
          </div>
          <p className="mt-2 max-w-xl text-sm text-[#565E74]">
            ¿Buscas una propiedad y no encuentras lo que quieres? Publica tu solicitud y{' '}
            {AGENT_CONFIG.name} junto a nuestros asesores te ofrecerán opciones.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSubmittedSuccess(false);
            setFormError(null);
            setPhoneError(null);
            setCreateOpen(true);
          }}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#155EEF] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#104BC2]"
        >
          <Plus className="h-4 w-4" />
          Publicar mi Búsqueda
        </button>
      </div>

      {loadingList ? (
        <div className="mt-10 flex items-center justify-center gap-2 rounded-2xl border border-[#DFE2ED] bg-[#F8FAFC] p-12 text-sm text-[#565E74]">
          <Loader2 className="h-4 w-4 animate-spin text-[#155EEF]" />
          Cargando búsquedas aprobadas...
        </div>
      ) : listError ? (
        <div
          role="alert"
          className="mt-10 flex items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-10 text-sm text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {listError}
        </div>
      ) : publicRequests.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-[#C3C6D1] bg-[#F8FAFC] p-12 text-center">
          <p className="font-display text-lg font-semibold text-[#0F172A]">
            Aún no hay búsquedas públicas aprobadas
          </p>
          <p className="mt-1 text-sm text-[#565E74]">
            Sé el primero en publicar lo que necesitas y un asesor te contactará pronto.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {publicRequests.map((req) => (
            <article
              key={req.id}
              onClick={() => setSelected(req)}
              className="flex cursor-pointer flex-col justify-between rounded-2xl border border-[#DFE2ED] bg-white p-5 transition duration-150 hover:-translate-y-0.5 hover:border-[#155EEF] hover:shadow-md"
            >
              <div>
                <h2 className="text-center font-display text-base font-bold leading-snug text-[#0F172A]">
                  {req.title}
                </h2>
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#565E74]">
                  {req.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#DFE2ED] pt-3.5 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#565E74]">
                  <Calendar className="h-3.5 w-3.5" />
                  {req.createdAt}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#155EEF]">
                  Ver más
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-[#DBE1FF] px-3 py-0.5 text-xs font-semibold text-[#0B3B6E]">
                  {isSupabaseConfigured
                    ? selected.transaction
                    : `${selected.transaction} · ${selected.category}`}
                </span>
                <h2 className="mt-2 font-display text-xl font-bold text-[#0F172A]">
                  {selected.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DFE2ED] text-[#565E74]"
                aria-label="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-4 rounded-xl bg-[#F8FAFC] p-4 text-xs">
              <div>
                <p className="text-[#565E74]">Ciudad</p>
                <p className="mt-0.5 inline-flex items-center gap-1 font-semibold text-[#0F172A]">
                  <MapPin className="h-3.5 w-3.5 text-[#155EEF]" />
                  {selected.city}
                </p>
              </div>
              <div>
                <p className="text-[#565E74]">Presupuesto ref.</p>
                <p className="mt-0.5 font-mono font-semibold text-[#0B3B6E]">
                  {selected.budgetText
                    ? selected.budgetText
                    : selected.budgetUSD > 0
                    ? `${formatUSD(selected.budgetUSD)} USD${
                        selected.transaction === 'Alquiler' ? '/mes' : ''
                      }`
                    : 'A convenir'}
                </p>
              </div>
              <div>
                <p className="text-[#565E74]">Publicado</p>
                <p className="mt-0.5 font-semibold text-[#0F172A]">{selected.createdAt}</p>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#565E74]">{selected.description}</p>

            {!isSupabaseConfigured && (
              <div className="mt-5 border-t border-[#DFE2ED] pt-4 text-xs text-[#565E74]">
                Solicitado por: <strong className="text-[#0F172A]">{selected.clientName}</strong>
              </div>
            )}

            <a
              href={buildWhatsAppUrl(
                `Hola ${AGENT_CONFIG.name} / Sierra Inmobiliaria, tengo una propiedad que coincide con la búsqueda: "${selected.title}" (${selected.city}).`,
                AGENT_CONFIG.whatsapp
              )}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#25D366] px-4 py-3 text-sm font-semibold text-[#002109] hover:brightness-95"
            >
              <MessageCircle className="h-4 w-4" />
              Ofrecer propiedad por WhatsApp
            </a>
          </div>
        </div>
      )}

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          onClick={closeCreateModal}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F172A]">
                  Publicar mi Búsqueda
                </h2>
                <p className="text-xs text-[#565E74]">
                  Describe lo que buscas y el asesor revisará tu solicitud para contactarte pronto.
                </p>
              </div>
              <button
                type="button"
                onClick={closeCreateModal}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DFE2ED] text-[#565E74]"
                aria-label="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submittedSuccess ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
                <h3 className="mt-3 font-display text-lg font-bold text-[#0F172A]">
                  ¡Solicitud enviada!
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm text-[#565E74]">
                  Nuestro asesor ({AGENT_CONFIG.name}) revisará tu búsqueda y se pondrá en contacto
                  contigo pronto.{' '}
                  {isSupabaseConfigured
                    ? 'Una vez aprobada, aparecerá publicada en esta sección.'
                    : 'Ya quedó visible en el modo demo local.'}
                </p>
                <button
                  type="button"
                  onClick={closeCreateModal}
                  className="mt-6 rounded-lg bg-[#0B3B6E] px-6 py-2.5 text-sm font-semibold text-white"
                >
                  Entendido
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <label className="block">
                  <span className="text-xs font-semibold text-[#0F172A]">Título de la búsqueda</span>
                  <input
                    required
                    type="text"
                    placeholder="Ej. Compra casa 3 habitaciones en El Trapiche"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#C3C6D1] px-3 py-2 text-sm outline-none focus:border-[#155EEF]"
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#0F172A]">Operación</span>
                    <select
                      value={form.transaction}
                      onChange={(e) =>
                        setForm({ ...form, transaction: e.target.value as TransactionType })
                      }
                      className="mt-1 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
                    >
                      <option value="Venta">Compra</option>
                      <option value="Alquiler">Alquiler</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-[#0F172A]">Categoría</span>
                    <select
                      value={form.category}
                      onChange={(e) =>
                        setForm({ ...form, category: e.target.value as PropertyCategory })
                      }
                      className="mt-1 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
                    >
                      {['Casa', 'Apartamento', 'Oficina', 'Local', 'Bodega', 'Terreno'].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-[#0F172A]">Ciudad</span>
                    <select
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
                    >
                      {CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-semibold text-[#0F172A]">
                    Presupuesto aproximado (USD)
                  </span>
                  <input
                    type="number"
                    placeholder="Ej. 200000"
                    value={form.budgetUSD}
                    onChange={(e) => setForm({ ...form, budgetUSD: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#C3C6D1] px-3 py-2 text-sm outline-none focus:border-[#155EEF]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-[#0F172A]">Descripción detallada</span>
                  <textarea
                    required
                    rows={3}
                    placeholder="Habitaciones, zona, parqueos, tipo de financiamiento..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#C3C6D1] px-3 py-2 text-sm outline-none focus:border-[#155EEF]"
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#0F172A]">Tu nombre</span>
                    <input
                      required
                      type="text"
                      value={form.clientName}
                      onChange={(e) => setForm({ ...form, clientName: e.target.value })}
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
                      placeholder="+504 9845-1200"
                      value={form.clientPhone}
                      onChange={(e) => {
                        setForm({ ...form, clientPhone: e.target.value });
                        if (phoneError) setPhoneError(null);
                      }}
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

                <label className="block">
                  <span className="text-xs font-semibold text-[#0F172A]">
                    Correo electrónico (opcional)
                  </span>
                  <input
                    type="email"
                    placeholder="correo@ejemplo.com"
                    value={form.clientEmail}
                    onChange={(e) => setForm({ ...form, clientEmail: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#C3C6D1] px-3 py-2 text-sm outline-none focus:border-[#155EEF]"
                  />
                </label>

                {formError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#155EEF] px-5 py-3 text-sm font-semibold text-white hover:bg-[#104BC2] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Enviando...' : 'Publicar solicitud ahora'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

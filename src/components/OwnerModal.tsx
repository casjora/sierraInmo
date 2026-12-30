import React, { useState } from 'react';
import { AlertCircle, Building2, CheckCircle2, Loader2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CITIES } from '../data/properties';
import { AGENT_CONFIG, isSupabaseConfigured } from '../lib/supabase';
import { insertPropertyRequest, operationToDb } from '../lib/supabaseService';
import { isValidHondurasPhone, normalizeHondurasPhone } from '../lib/timezone';
import { PropertyCategory, TransactionType } from '../types';

export const OwnerModal: React.FC = () => {
  const { ownerModalOpen, setOwnerModalOpen, addOwnerLead } = useApp();
  const [submitted, setSubmitted] = useState(false);
  const [submittedName, setSubmittedName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const [form, setForm] = useState({
    ownerName: '',
    phone: '',
    email: '',
    transaction: 'Venta' as TransactionType,
    category: 'Casa' as PropertyCategory,
    city: 'Tegucigalpa',
    estimatedPriceUSD: '',
    description: '',
  });

  if (!ownerModalOpen) return null;

  const handleClose = () => {
    setSubmitted(false);
    setErrorMsg(null);
    setPhoneError(null);
    setSubmitting(false);
    setOwnerModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setPhoneError(null);

    if (!isValidHondurasPhone(form.phone)) {
      setPhoneError('Usa el formato +504 seguido de 8 dígitos (ej. +504 9845-1200).');
      return;
    }

    const formattedPhone = normalizeHondurasPhone(form.phone);
    const estimatedPrice = form.estimatedPriceUSD ? Number(form.estimatedPriceUSD) : undefined;
    const ownerName = form.ownerName.trim();

    setSubmitting(true);
    const result = await insertPropertyRequest({
      requestType: 'vender_alquilar',
      title: `${form.transaction === 'Venta' ? 'Vender' : 'Alquilar'} ${form.category} en ${form.city}`,
      description: form.description.trim(),
      city: form.city,
      operation: operationToDb(form.transaction),
      budgetText: estimatedPrice ? `$${estimatedPrice.toLocaleString('en-US')} USD` : undefined,
      clientName: ownerName,
      clientPhone: formattedPhone,
      clientEmail: form.email.trim() || undefined,
    });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(result.errorMessage || 'No se pudo enviar tu solicitud. Intenta nuevamente.');
      return;
    }

    if (!isSupabaseConfigured) {
      addOwnerLead({
        ownerName,
        phone: formattedPhone,
        email: form.email.trim(),
        transaction: form.transaction,
        category: form.category,
        city: form.city,
        estimatedPriceUSD: estimatedPrice,
        description: form.description.trim(),
      });
    }

    setSubmittedName(ownerName);
    setSubmitted(true);
    setForm({
      ownerName: '',
      phone: '',
      email: '',
      transaction: 'Venta',
      category: 'Casa',
      city: 'Tegucigalpa',
      estimatedPriceUSD: '',
      description: '',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DBE1FF] text-[#0B3B6E]">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                Publica tu propiedad con Sierra
              </h2>
              <p className="text-xs text-[#565E74]">
                {AGENT_CONFIG.name} y nuestro equipo comercial te contactarán para valoración y captación.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DFE2ED] text-[#565E74]"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h3 className="mt-3 font-display text-lg font-bold text-[#0F172A]">
              Solicitud recibida
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-[#565E74]">
              Gracias, {submittedName}. El asesor revisará tu propiedad y se pondrá en contacto contigo pronto.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-5 rounded-lg bg-[#0B3B6E] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Cerrar
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold text-[#0F172A]">Nombre del propietario</span>
                <input
                  required
                  type="text"
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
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
                  value={form.phone}
                  onChange={(e) => {
                    setForm({ ...form, phone: e.target.value });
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
              <span className="text-xs font-semibold text-[#0F172A]">Correo electrónico</span>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#C3C6D1] px-3 py-2 text-sm outline-none focus:border-[#155EEF]"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="text-xs font-semibold text-[#0F172A]">¿Qué deseas hacer?</span>
                <select
                  value={form.transaction}
                  onChange={(e) =>
                    setForm({ ...form, transaction: e.target.value as TransactionType })
                  }
                  className="mt-1 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm outline-none focus:border-[#155EEF]"
                >
                  <option value="Venta">Vender</option>
                  <option value="Alquiler">Alquilar</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#0F172A]">Tipo</span>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as PropertyCategory })
                  }
                  className="mt-1 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm outline-none focus:border-[#155EEF]"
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
                  className="mt-1 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm outline-none focus:border-[#155EEF]"
                >
                  {CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                  <option value="Otra">Otra</option>
                </select>
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F172A]">
                Precio estimado en USD (opcional)
              </span>
              <input
                type="number"
                placeholder="Ej. 250000"
                value={form.estimatedPriceUSD}
                onChange={(e) => setForm({ ...form, estimatedPriceUSD: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#C3C6D1] px-3 py-2 text-sm outline-none focus:border-[#155EEF]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F172A]">
                Detalles de la propiedad
              </span>
              <textarea
                required
                rows={3}
                placeholder="Colonia, área aproximada, habitaciones, parqueos y estado legal..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#C3C6D1] px-3 py-2 text-sm outline-none focus:border-[#155EEF]"
              />
            </label>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#155EEF] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#104BC2] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Enviando solicitud...' : 'Enviar solicitud de captación'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

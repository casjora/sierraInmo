import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Calendar,
  Car,
  CheckCircle2,
  MapPin,
  Maximize2,
  MessageCircle,
  Scale,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildWhatsAppUrl, formatHNL, formatUSD } from '../utils/format';
import { MortgageCalculator } from '../components/MortgageCalculator';
import { SafeImage } from '../components/SafeImage';

export const PropertyDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const {
    properties,
    exchangeRate,
    openScheduleModal,
    getAgentById,
    compareIds,
    toggleCompare,
  } = useApp();

  const property = properties.find((p) => p.slug === slug);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    setActiveImage(0);
  }, [slug]);

  if (!property) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          Propiedad no encontrada
        </h1>
        <p className="mt-2 text-sm text-[#565E74]">
          Es posible que el enlace haya cambiado o que la propiedad ya no esté disponible.
        </p>
        <Link
          to="/propiedades"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0B3B6E] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al catálogo
        </Link>
      </div>
    );
  }

  const agent = getAgentById(property.agentId);
  const isCompared = compareIds.includes(property.id);
  const waUrl = buildWhatsAppUrl(
    `Hola ${agent.name} / Sierra Inmobiliaria, me interesa la propiedad ${property.code} (${property.title}) en ${property.city}.`
  );

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#565E74]">
          <Link to="/" className="hover:text-[#0B3B6E]">
            Inicio
          </Link>
          <span>/</span>
          <Link to="/propiedades" className="hover:text-[#0B3B6E]">
            Propiedades
          </Link>
          <span>/</span>
          <span className="font-mono font-medium text-[#0B3B6E]">{property.code}</span>
        </div>
        <button
          type="button"
          onClick={() => toggleCompare(property.id)}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
            isCompared
              ? 'border-[#155EEF] bg-[#DBE1FF] text-[#0B3B6E]'
              : 'border-[#DFE2ED] bg-white text-[#565E74] hover:border-[#155EEF]'
          }`}
        >
          <Scale className="h-3.5 w-3.5" />
          {isCompared ? 'En comparador' : 'Agregar al comparador'}
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.55fr_1fr]">
        <div>
          <div className="relative overflow-hidden rounded-2xl border border-[#DFE2ED] bg-slate-100">
            <SafeImage
              src={property.images[activeImage] || property.images[0]}
              alt={property.title}
              fallbackLabel={property.code}
              loading="eager"
              className="aspect-[16/10] w-full object-cover"
            />
            <span className="absolute left-4 top-4 rounded-full bg-[#155EEF] px-3.5 py-1 text-xs font-semibold text-white shadow">
              {property.transaction}
            </span>
          </div>

          {property.images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {property.images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    activeImage === i ? 'border-[#155EEF]' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <SafeImage src={img} alt={`${property.title} vista ${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="mt-8 rounded-2xl border border-[#DFE2ED] bg-white p-6">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Descripción de la propiedad
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#565E74]">{property.description}</p>

            <h3 className="mt-6 font-display text-base font-bold text-[#0F172A]">
              Características destacadas
            </h3>
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {property.features.map((feat) => (
                <li key={feat} className="flex items-center gap-2 text-sm text-[#0F172A]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#155EEF]" />
                  {feat}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="space-y-5">
          <div className="sticky top-24 rounded-2xl border border-[#DFE2ED] bg-white p-6 shadow-sm">
            <span className="rounded border border-[#DFE2ED] bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-xs font-medium text-[#0F172A]">
              {property.code} · {property.category}
            </span>

            <h1 className="mt-3 font-display text-2xl font-bold text-[#0F172A]">
              {property.title}
            </h1>

            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[#565E74]">
              <MapPin className="h-4 w-4 shrink-0 text-[#155EEF]" />
              {property.address}
            </p>

            <div className="mt-5 rounded-xl bg-[#F8FAFC] p-4">
              <p className="text-xs font-medium text-[#565E74]">
                Precio de {property.transaction.toLowerCase()}
              </p>
              <p className="mt-0.5 font-display text-3xl font-bold tabular-nums text-[#0B3B6E]">
                {formatUSD(property.priceUSD)} USD
                {property.transaction === 'Alquiler' && (
                  <span className="text-base font-medium text-[#565E74]"> /mes</span>
                )}
              </p>
              <p className="mt-0.5 font-mono text-xs text-[#565E74]">
                Aprox. {formatHNL(property.priceUSD, exchangeRate)} (Tasa L {exchangeRate.toFixed(2)})
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4 lg:grid-cols-2">
              {property.bedrooms > 0 && (
                <div className="flex items-center gap-2 rounded-lg border border-[#DFE2ED] p-3">
                  <BedDouble className="h-4 w-4 text-[#155EEF]" />
                  <span>{property.bedrooms} Hab.</span>
                </div>
              )}
              {property.bathrooms > 0 && (
                <div className="flex items-center gap-2 rounded-lg border border-[#DFE2ED] p-3">
                  <Bath className="h-4 w-4 text-[#155EEF]" />
                  <span>{property.bathrooms} Baños</span>
                </div>
              )}
              {property.parking > 0 && (
                <div className="flex items-center gap-2 rounded-lg border border-[#DFE2ED] p-3">
                  <Car className="h-4 w-4 text-[#155EEF]" />
                  <span>{property.parking} Parqueos</span>
                </div>
              )}
              <div className="flex items-center gap-2 rounded-lg border border-[#DFE2ED] p-3">
                <Maximize2 className="h-4 w-4 text-[#155EEF]" />
                <span>
                  {property.areaValue} {property.areaUnit}
                </span>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3 border-t border-[#DFE2ED] pt-5">
              <SafeImage
                src={agent.avatar || ''}
                alt={agent.name}
                className="h-12 w-12 shrink-0 rounded-full object-cover"
              />
              <div>
                <p className="font-display text-sm font-bold text-[#0F172A]">{agent.name}</p>
                <p className="text-xs text-[#565E74]">{agent.title}</p>
                <p className="font-mono text-xs text-[#0B3B6E]">{agent.phone}</p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => openScheduleModal(property)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B3B6E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#082C54]"
              >
                <Calendar className="h-4 w-4" />
                Agendar visita (Calendario)
              </button>

              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#25D366] px-5 py-3 text-sm font-semibold text-[#002109] transition hover:brightness-95"
              >
                <MessageCircle className="h-4 w-4" />
                Consultar por WhatsApp
              </a>
            </div>
          </div>
        </aside>
      </div>

      {property.transaction === 'Venta' && (
        <section className="mt-12">
          <h2 className="mb-5 font-display text-2xl font-bold text-[#0F172A]">
            Simula tu financiamiento para esta propiedad
          </h2>
          <MortgageCalculator initialPriceUSD={property.priceUSD} />
        </section>
      )}
    </div>
  );
};

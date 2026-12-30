import React from 'react';
import { Link } from 'react-router-dom';
import { Bath, BedDouble, Check, MapPin, Maximize2, Mountain } from 'lucide-react';
import { Property } from '../types';
import { useApp } from '../context/AppContext';
import { formatHNL, formatUSD } from '../utils/format';
import { SafeImage } from './SafeImage';

interface PropertyCardProps {
  property: Property;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({ property }) => {
  const { exchangeRate, compareIds, toggleCompare, openScheduleModal } = useApp();
  const isCompared = compareIds.includes(property.id);
  const compareDisabled = !isCompared && compareIds.length >= 3;
  const priceSuffix = property.transaction === 'Alquiler' ? '/mes' : '';

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#DFE2ED] bg-white transition duration-150 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/70">
      <Link
        to={`/propiedad/${property.slug}`}
        className="relative block aspect-[16/10] overflow-hidden bg-slate-100"
      >
        <SafeImage
          src={property.images[0]}
          alt={property.title}
          fallbackLabel={property.code}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <span className="absolute right-3 top-3 rounded-full bg-[#155EEF] px-3 py-1 text-xs font-semibold text-white shadow-sm">
          {property.transaction}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded border border-[#DFE2ED] bg-[#F8FAFC] px-2 py-0.5 font-mono text-xs font-medium text-[#0F172A]">
            {property.code}
          </span>

          <button
            type="button"
            disabled={compareDisabled}
            onClick={() => toggleCompare(property.id)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium transition ${
              isCompared
                ? 'text-[#155EEF]'
                : compareDisabled
                ? 'cursor-not-allowed text-slate-300'
                : 'text-[#565E74] hover:text-[#0B3B6E]'
            }`}
          >
            <span
              className={`flex h-4 w-4 items-center justify-center rounded-full border transition ${
                isCompared
                  ? 'border-[#155EEF] bg-[#155EEF] text-white'
                  : 'border-[#C3C6D1] bg-white'
              }`}
            >
              {isCompared && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
            </span>
            Comparar
          </button>
        </div>

        <Link to={`/propiedad/${property.slug}`} className="mt-3 block">
          <div className="flex flex-wrap items-baseline gap-1.5 tabular-nums">
            <span className="font-display text-lg font-bold text-[#0F172A]">
              {formatUSD(property.priceUSD)} USD{priceSuffix}
            </span>
            <span className="font-mono text-xs text-[#565E74]">
              · {formatHNL(property.priceUSD, exchangeRate)}
            </span>
          </div>
          <h3 className="mt-1 line-clamp-1 font-display text-[15px] font-semibold text-[#0B3B6E] group-hover:text-[#155EEF]">
            {property.title}
          </h3>
        </Link>

        <p className="mt-1.5 flex items-center gap-1 text-xs text-[#565E74]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#155EEF]" />
          <span className="truncate">
            {property.neighborhood}, {property.city}
          </span>
        </p>

        <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#F1F5F9] pt-3 text-xs text-[#565E74]">
          {property.category === 'Terreno' ? (
            <span className="inline-flex items-center gap-1">
              <Mountain className="h-3.5 w-3.5" />
              Topografía {property.topography || 'plana'}
            </span>
          ) : property.bedrooms > 0 ? (
            <span className="inline-flex items-center gap-1">
              <BedDouble className="h-3.5 w-3.5" />
              {property.bedrooms} hab
            </span>
          ) : (
            <span className="inline-flex items-center gap-1">
              <BedDouble className="h-3.5 w-3.5" />
              {property.category}
            </span>
          )}

          {property.bathrooms > 0 && (
            <span className="inline-flex items-center gap-1">
              <Bath className="h-3.5 w-3.5" />
              {property.bathrooms} baños
            </span>
          )}

          <span className="inline-flex items-center gap-1">
            <Maximize2 className="h-3.5 w-3.5" />
            {property.areaValue} {property.areaUnit}
          </span>
        </div>

        <button
          type="button"
          onClick={() => openScheduleModal(property)}
          className="mt-4 w-full rounded-lg bg-[#0B3B6E] px-4 py-2.5 text-sm font-semibold text-white transition duration-150 hover:bg-[#082C54] active:scale-[0.99]"
        >
          Ver disponibilidad / Agendar
        </button>
      </div>
    </article>
  );
};

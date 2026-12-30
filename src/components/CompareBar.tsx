import React from 'react';
import { Calendar, Scale, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatHNL, formatUSD } from '../utils/format';
import { SafeImage } from './SafeImage';

export const CompareBar: React.FC = () => {
  const {
    properties,
    compareIds,
    toggleCompare,
    clearCompare,
    compareModalOpen,
    setCompareModalOpen,
    exchangeRate,
    openScheduleModal,
    getAgentById,
  } = useApp();

  const selected = properties.filter((p) => compareIds.includes(p.id));
  if (selected.length === 0) return null;

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#DFE2ED] bg-white/95 shadow-2xl backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B3B6E]">
              <Scale className="h-4 w-4 text-[#155EEF]" />
              Comparador ({selected.length}/3)
            </span>

            <div className="flex flex-wrap gap-2">
              {selected.map((item) => (
                <div
                  key={item.id}
                  className="inline-flex items-center gap-2 rounded-full border border-[#DFE2ED] bg-[#F8FAFC] py-1 pl-2 pr-2.5 text-xs"
                >
                  <SafeImage
                    src={item.images[0]}
                    alt={item.title}
                    className="h-5 w-5 rounded-full object-cover"
                  />
                  <span className="font-mono font-medium text-[#0F172A]">{item.code}</span>
                  <button
                    type="button"
                    onClick={() => toggleCompare(item.id)}
                    className="text-[#565E74] hover:text-[#BA1A1A]"
                    aria-label={`Quitar ${item.code}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearCompare}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DFE2ED] px-3 py-2 text-xs font-medium text-[#565E74] hover:bg-[#F8FAFC]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Limpiar
            </button>
            <button
              type="button"
              onClick={() => setCompareModalOpen(true)}
              className="rounded-lg bg-[#155EEF] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#104BC2]"
            >
              Comparar lado a lado
            </button>
          </div>
        </div>
      </div>

      {compareModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          onClick={() => setCompareModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-5xl overflow-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#DFE2ED] pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F172A]">
                  Comparación lado a lado
                </h2>
                <p className="text-sm text-[#565E74]">
                  Tasa referencial: L {exchangeRate.toFixed(2)} por USD
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DFE2ED] text-[#565E74] hover:bg-[#F8FAFC]"
                aria-label="Cerrar comparador"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="w-40 p-3 text-left text-xs font-semibold uppercase text-[#565E74]">
                      Característica
                    </th>
                    {selected.map((p) => (
                      <th key={p.id} className="p-3 text-left align-top">
                        <div className="overflow-hidden rounded-xl border border-[#DFE2ED]">
                          <SafeImage
                            src={p.images[0]}
                            alt={p.title}
                            fallbackLabel={p.code}
                            className="h-32 w-full object-cover"
                          />
                        </div>
                        <div className="mt-2 font-mono text-xs text-[#565E74]">{p.code}</div>
                        <div className="font-display text-sm font-bold text-[#0B3B6E]">{p.title}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFE2ED]">
                  <tr>
                    <td className="p-3 font-medium text-[#565E74]">Operación / Tipo</td>
                    {selected.map((p) => (
                      <td key={p.id} className="p-3">
                        <span className="rounded-full bg-[#DBE1FF] px-2.5 py-0.5 text-xs font-semibold text-[#0B3B6E]">
                          {p.transaction}
                        </span>{' '}
                        <span className="text-xs text-[#565E74]">{p.category}</span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 font-medium text-[#565E74]">Precio USD</td>
                    {selected.map((p) => (
                      <td key={p.id} className="p-3 font-display font-bold tabular-nums text-[#0F172A]">
                        {formatUSD(p.priceUSD)}
                        {p.transaction === 'Alquiler' ? '/mes' : ''}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 font-medium text-[#565E74]">Precio HNL</td>
                    {selected.map((p) => (
                      <td key={p.id} className="p-3 font-mono text-xs tabular-nums text-[#565E74]">
                        {formatHNL(p.priceUSD, exchangeRate)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 font-medium text-[#565E74]">Ubicación</td>
                    {selected.map((p) => (
                      <td key={p.id} className="p-3 text-[#0F172A]">
                        {p.neighborhood}, {p.city}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 font-medium text-[#565E74]">Área</td>
                    {selected.map((p) => (
                      <td key={p.id} className="p-3 font-mono text-xs">
                        {p.areaValue} {p.areaUnit}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 font-medium text-[#565E74]">Habitaciones / Baños</td>
                    {selected.map((p) => (
                      <td key={p.id} className="p-3">
                        {p.bedrooms || '—'} hab · {p.bathrooms || '—'} baños
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 font-medium text-[#565E74]">Parqueos</td>
                    {selected.map((p) => (
                      <td key={p.id} className="p-3">
                        {p.parking || '—'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 font-medium text-[#565E74]">Asesor</td>
                    {selected.map((p) => (
                      <td key={p.id} className="p-3 text-xs font-medium text-[#0B3B6E]">
                        {getAgentById(p.agentId).name}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3" />
                    {selected.map((p) => (
                      <td key={p.id} className="p-3">
                        <button
                          type="button"
                          onClick={() => {
                            setCompareModalOpen(false);
                            openScheduleModal(p);
                          }}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0B3B6E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#082C54]"
                        >
                          <Calendar className="h-3.5 w-3.5" />
                          Agendar visita
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CITIES } from '../data/properties';
import { PropertyCard } from '../components/PropertyCard';

export const PropertiesPage: React.FC = () => {
  const { properties } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [operation, setOperation] = useState(searchParams.get('operacion') || '');
  const [category, setCategory] = useState(searchParams.get('categoria') || '');
  const [city, setCity] = useState(searchParams.get('ciudad') || '');
  const [minBeds, setMinBeds] = useState(searchParams.get('hab') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max') || '');
  const [query, setQuery] = useState(searchParams.get('codigo') || '');

  useEffect(() => {
    setOperation(searchParams.get('operacion') || '');
    setCategory(searchParams.get('categoria') || '');
    setCity(searchParams.get('ciudad') || '');
    setMinBeds(searchParams.get('hab') || '');
    setMaxPrice(searchParams.get('max') || '');
    setQuery(searchParams.get('codigo') || '');
  }, [searchParams]);

  const filtered = useMemo(() => {
    return properties.filter((p) => {
      if (operation && p.transaction !== operation) return false;
      if (category && p.category !== category) return false;
      if (city && p.city !== city) return false;
      if (minBeds && p.bedrooms < Number(minBeds)) return false;
      if (maxPrice && p.priceUSD > Number(maxPrice)) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${p.code} ${p.title} ${p.city} ${p.neighborhood} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [properties, operation, category, city, minBeds, maxPrice, query]);

  const resetFilters = () => {
    setOperation('');
    setCategory('');
    setCity('');
    setMinBeds('');
    setMaxPrice('');
    setQuery('');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="text-xs font-medium text-[#565E74]">
          Inicio / <span className="font-semibold text-[#0B3B6E]">Propiedades</span>
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#0F172A]">
          Catálogo de Propiedades
        </h1>
        <p className="mt-1 text-sm text-[#565E74]">
          Filtra por tipo, ciudad, código HN o selecciona hasta 3 propiedades para compararlas.
        </p>
      </div>

      <div className="rounded-2xl border border-[#DFE2ED] bg-[#F8FAFC] p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#565E74]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Código (HN-101) o palabra clave..."
              className="w-full rounded-lg border border-[#C3C6D1] bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#155EEF]"
            />
          </div>

          <select
            value={operation}
            onChange={(e) => setOperation(e.target.value)}
            className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#155EEF]"
          >
            <option value="">Venta y Alquiler</option>
            <option value="Venta">Venta</option>
            <option value="Alquiler">Alquiler</option>
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#155EEF]"
          >
            <option value="">Todas las categorías</option>
            {['Casa', 'Apartamento', 'Oficina', 'Local', 'Bodega', 'Terreno'].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="rounded-lg border border-[#C3C6D1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#155EEF]"
          >
            <option value="">Todas las ciudades</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C3C6D1] bg-white px-3 py-2.5 text-sm font-medium text-[#0B3B6E] hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            Limpiar
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-2">
            {['Casa', 'Apartamento', 'Oficina', 'Local', 'Bodega', 'Terreno'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(category === c ? '' : c)}
                className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition ${
                  category === c
                    ? 'bg-[#0B3B6E] text-white'
                    : 'border border-[#DFE2ED] bg-white text-[#565E74] hover:border-[#155EEF]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <span className="ml-auto text-xs font-medium text-[#565E74]">
            {filtered.length} {filtered.length === 1 ? 'resultado' : 'resultados'}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-[#C3C6D1] bg-[#F8FAFC] p-12 text-center">
          <p className="font-display text-lg font-semibold text-[#0F172A]">
            No encontramos propiedades con esos filtros
          </p>
          <p className="mt-1 text-sm text-[#565E74]">
            Prueba limpiando los filtros o publica una solicitud personalizada en la sección de Búsquedas.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-lg bg-[#0B3B6E] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Ver todas las propiedades
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}
    </div>
  );
};

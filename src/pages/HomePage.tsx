import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, QrCode, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORY_META, CITIES, HERO_IMAGE } from '../data/properties';
import { PropertyCard } from '../components/PropertyCard';
import { MortgageCalculator } from '../components/MortgageCalculator';
import { SafeImage } from '../components/SafeImage';

export const HomePage: React.FC = () => {
  const { properties } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'Todas' | 'Venta' | 'Alquiler'>('Todas');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [codeMode, setCodeMode] = useState(false);
  const [codeQuery, setCodeQuery] = useState('');

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    properties.forEach((p) => {
      map[p.category] = (map[p.category] || 0) + 1;
    });
    return map;
  }, [properties]);

  const featuredProperties = useMemo(() => {
    const featured = properties.filter((p) => p.featured);
    return (featured.length >= 6 ? featured : properties).slice(0, 6);
  }, [properties]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (codeMode && codeQuery.trim()) {
      const match = properties.find(
        (p) => p.code.toLowerCase() === codeQuery.trim().toLowerCase()
      );
      if (match) {
        navigate(`/propiedad/${match.slug}`);
        return;
      }
      navigate(`/propiedades?codigo=${encodeURIComponent(codeQuery.trim())}`);
      return;
    }

    const params = new URLSearchParams();
    if (tab !== 'Todas') params.set('operacion', tab);
    if (category) params.set('categoria', category);
    if (city) params.set('ciudad', city);
    if (bedrooms) params.set('hab', bedrooms);
    if (maxPrice) params.set('max', maxPrice);
    navigate(`/propiedades?${params.toString()}`);
  };

  return (
    <div>
      <section className="relative flex min-h-[520px] items-center overflow-hidden bg-[#0B3B6E]">
        <SafeImage
          src={HERO_IMAGE}
          alt="Paisaje de montañas de Honduras"
          loading="eager"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900/45 via-slate-900/40 to-slate-900/65" />

        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 py-16 text-center sm:px-6">
          <h1 className="text-balance mx-auto max-w-3xl font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl sm:leading-[54px]">
            Encuentra tu próxima propiedad en Honduras
          </h1>

          <div className="mx-auto mt-5 max-w-2xl rounded-2xl border border-white/20 bg-[#0B3B6E]/65 px-6 py-4 backdrop-blur-md">
            <p className="text-sm font-medium leading-relaxed text-white/95 sm:text-base">
              Casas, apartamentos, oficinas y terrenos verificados en Tegucigalpa, San Pedro Sula,
              Santa Lucía, Valle de Ángeles y Comayagua.
            </p>
          </div>

          <div className="mx-auto mt-8 max-w-5xl text-left">
            <div className="inline-flex overflow-hidden rounded-t-xl bg-white/95 shadow-sm">
              {(['Todas', 'Venta', 'Alquiler'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`whitespace-nowrap px-6 py-2.5 text-sm font-semibold transition ${
                    tab === t
                      ? 'bg-[#0B3B6E] text-white'
                      : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleSearch}
              className="rounded-b-2xl rounded-tr-2xl bg-white p-4 shadow-xl sm:p-5"
            >
              {codeMode ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <label className="block flex-1">
                    <span className="text-xs font-semibold text-[#565E74]">
                      Código de propiedad (Ej. HN-101, HN-104, HN-112)
                    </span>
                    <input
                      type="text"
                      value={codeQuery}
                      onChange={(e) => setCodeQuery(e.target.value)}
                      placeholder="Ingresa el código HN-XXX"
                      className="mt-1.5 w-full rounded-lg border border-[#C3C6D1] px-4 py-2.5 font-mono text-sm uppercase outline-none focus:border-[#155EEF]"
                    />
                  </label>
                  <button
                    type="submit"
                    className="inline-flex h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#0B3B6E] px-6 text-sm font-semibold text-white transition hover:bg-[#082C54]"
                  >
                    <Search className="h-4 w-4" />
                    Buscar código
                  </button>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.1fr_1.1fr_0.9fr_1fr_auto] lg:items-end">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#565E74]">Tipo de Propiedad</span>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#155EEF]"
                    >
                      <option value="">Todos los tipos</option>
                      {['Casa', 'Apartamento', 'Oficina', 'Local', 'Bodega', 'Terreno'].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-[#565E74]">Ciudad / Colonia</span>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#155EEF]"
                    >
                      <option value="">Toda Honduras</option>
                      {CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-[#565E74]">Habitaciones</span>
                    <select
                      value={bedrooms}
                      onChange={(e) => setBedrooms(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#155EEF]"
                    >
                      <option value="">Cualquiera</option>
                      <option value="2">2+ hab</option>
                      <option value="3">3+ hab</option>
                      <option value="4">4+ hab</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-[#565E74]">Presupuesto</span>
                    <select
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#155EEF]"
                    >
                      <option value="">Sin límite</option>
                      <option value="2500">Hasta $2,500/mes</option>
                      <option value="150000">Hasta $150,000</option>
                      <option value="250000">Hasta $250,000</option>
                      <option value="400000">Hasta $400,000</option>
                    </select>
                  </label>

                  <button
                    type="submit"
                    className="inline-flex h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#0B3B6E] px-6 text-sm font-semibold text-white transition hover:bg-[#082C54]"
                  >
                    <Search className="h-4 w-4" />
                    Buscar
                  </button>
                </div>
              )}
            </form>

            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setCodeMode((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white underline-offset-4 hover:underline"
              >
                <QrCode className="h-3.5 w-3.5" />
                {codeMode ? 'Volver a filtros avanzados' : 'Buscar por código'}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-[300px_1fr]">
          <div>
            <h2 className="text-balance font-display text-3xl font-bold leading-tight text-[#0F172A]">
              Propiedades Residenciales
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#565E74]">
              Residencias familiares en circuitos cerrados y apartamentos contemporáneos con
              amenidades y seguridad 24/7.
            </p>
            <Link
              to="/propiedades?categoria=Casa"
              className="mt-4 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-[#155EEF] hover:text-[#0B3B6E]"
            >
              Ver más <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {CATEGORY_META.residential.map((item) => (
              <button
                key={item.category}
                type="button"
                onClick={() => navigate(`/propiedades?categoria=${encodeURIComponent(item.category)}`)}
                className="group relative aspect-[16/10] overflow-hidden rounded-2xl text-left shadow-sm"
              >
                <SafeImage
                  src={item.image}
                  alt={item.label}
                  fallbackLabel={item.label}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/20 to-transparent" />
                <div className="absolute bottom-5 left-5 text-white">
                  <p className="text-xs font-medium text-white/85">
                    {counts[item.category] || 0}{' '}
                    {(counts[item.category] || 0) === 1 ? 'Propiedad' : 'Propiedades'} · {item.label}
                  </p>
                  <h3 className="mt-0.5 font-display text-2xl font-bold">{item.label}</h3>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 pb-14 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-[300px_1fr]">
          <div>
            <h2 className="text-balance font-display text-3xl font-bold leading-tight text-[#0F172A]">
              Comerciales y Terrenos
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#565E74]">
              Espacios estratégicos para tu empresa, inversión comercial o desarrollo industrial en
              corredores clave de Honduras.
            </p>
            <Link
              to="/propiedades?categoria=Oficina"
              className="mt-4 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-[#155EEF] hover:text-[#0B3B6E]"
            >
              Ver más <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {CATEGORY_META.commercial.map((item) => (
              <button
                key={item.category}
                type="button"
                onClick={() => navigate(`/propiedades?categoria=${encodeURIComponent(item.category)}`)}
                className="group relative aspect-[4/3] overflow-hidden rounded-2xl text-left shadow-sm"
              >
                <SafeImage
                  src={item.image}
                  alt={item.label}
                  fallbackLabel={item.label}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/20 to-transparent" />
                <div className="absolute bottom-3.5 left-3.5 text-white">
                  <p className="text-[11px] font-medium text-white/85">
                    {counts[item.category] || 0}{' '}
                    {(counts[item.category] || 0) === 1 ? 'Propiedad' : 'Propiedades'}
                  </p>
                  <h3 className="font-display text-lg font-bold">{item.label}</h3>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[#DFE2ED] bg-white py-14">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-bold text-[#0F172A]">
                Últimas Propiedades Publicadas
              </h2>
              <p className="mt-1.5 text-sm text-[#565E74]">
                Selección actualizada (modo demo) en Tegucigalpa, San Pedro Sula, Santa Lucía,
                Valle de Ángeles y Comayagua.
              </p>
            </div>
            <Link
              to="/propiedades"
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#DFE2ED] px-4 py-2 text-xs font-semibold text-[#0B3B6E] transition hover:bg-[#F8FAFC]"
            >
              Ver catálogo completo ({properties.length})
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProperties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 pb-16 sm:px-6">
        <MortgageCalculator compact />
      </section>
    </div>
  );
};

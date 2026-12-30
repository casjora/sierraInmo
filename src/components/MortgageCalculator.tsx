import React, { useEffect, useState } from 'react';
import { Calculator } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calculateMortgage, formatNumber } from '../utils/format';

interface MortgageCalculatorProps {
  compact?: boolean;
  initialPriceUSD?: number;
}

export const MortgageCalculator: React.FC<MortgageCalculatorProps> = ({
  compact = false,
  initialPriceUSD = 250000,
}) => {
  const { exchangeRate, setExchangeRate } = useApp();
  const [currency, setCurrency] = useState<'USD' | 'HNL'>('USD');
  const [priceUSD, setPriceUSD] = useState<number>(initialPriceUSD);
  const [downPaymentPct, setDownPaymentPct] = useState<number>(20);
  const [years, setYears] = useState<number>(20);
  const [annualRate, setAnnualRate] = useState<number>(9.5);

  useEffect(() => {
    setPriceUSD(initialPriceUSD);
  }, [initialPriceUSD]);

  const displayedPropertyValue =
    currency === 'USD' ? Math.round(priceUSD) : Math.round(priceUSD * exchangeRate);

  const handlePropertyValueChange = (val: number) => {
    const clean = Math.max(0, val || 0);
    setPriceUSD(currency === 'USD' ? clean : clean / Math.max(1, exchangeRate));
  };

  const result = calculateMortgage(displayedPropertyValue, downPaymentPct, years, annualRate);
  const symbol = currency === 'USD' ? '$' : 'L ';
  const code = currency === 'USD' ? 'USD' : 'HNL';

  if (compact) {
    return (
      <div className="rounded-2xl border border-[#DFE2ED] bg-[#F8FAFC] p-6 sm:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-[270px_1fr_250px]">
          <div>
            <h3 className="font-display text-xl font-bold leading-tight text-[#0F172A]">
              Calcula tu cuota mensual en HNL o USD
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#565E74]">
              Simulación referencial con tasa preferencial (9.5%) o banca privada (11.5%).
              Tasa cambio: L {exchangeRate.toFixed(2)}.
            </p>
            <div className="mt-4 inline-flex overflow-hidden rounded-lg border border-[#C3C6D1] bg-white">
              {(['USD', 'HNL'] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setCurrency(curr)}
                  className={`whitespace-nowrap px-4 py-1.5 text-xs font-semibold transition ${
                    currency === curr ? 'bg-[#0B3B6E] text-white' : 'text-[#565E74] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {curr === 'USD' ? 'USD ($)' : 'HNL (L)'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-semibold text-[#565E74]">Valor propiedad ({code})</span>
              <input
                type="number"
                value={displayedPropertyValue}
                onChange={(e) => handlePropertyValueChange(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 font-mono text-sm tabular-nums outline-none focus:border-[#155EEF]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#565E74]">Prima (%)</span>
              <select
                value={downPaymentPct}
                onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 font-mono text-sm outline-none focus:border-[#155EEF]"
              >
                {[10, 15, 20, 25, 30, 35, 40].map((p) => (
                  <option key={p} value={p}>
                    {p}%
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#565E74]">Plazo (años)</span>
              <select
                value={years}
                onChange={(e) => setYears(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 font-mono text-sm outline-none focus:border-[#155EEF]"
              >
                {[5, 10, 15, 20, 25].map((y) => (
                  <option key={y} value={y}>
                    {y} años
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="rounded-xl bg-[#D5E3FF] p-5 text-[#001C3B]">
            <p className="text-xs font-medium text-[#0B3B6E]">Cuota mensual estimada</p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">
              {symbol}
              {formatNumber(Math.round(result.monthly))} {code} / mes
            </p>
            <div className="mt-2 flex gap-2">
              {[9.5, 11.5].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setAnnualRate(r)}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                    annualRate === r
                      ? 'bg-[#0B3B6E] text-white'
                      : 'bg-white/70 text-[#0B3B6E] hover:bg-white'
                  }`}
                >
                  {r}%
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const principalPct =
    result.totalPaid > 0 ? Math.round((result.principal / result.totalPaid) * 100) : 50;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="rounded-2xl border border-[#DFE2ED] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DFE2ED] pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DBE1FF] text-[#0B3B6E]">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Parámetros del préstamo
              </h2>
              <p className="text-xs text-[#565E74]">Cálculo referencial para banca hondureña</p>
            </div>
          </div>

          <div className="inline-flex overflow-hidden rounded-lg border border-[#C3C6D1] bg-[#F8FAFC]">
            {(['USD', 'HNL'] as const).map((curr) => (
              <button
                key={curr}
                type="button"
                onClick={() => setCurrency(curr)}
                className={`whitespace-nowrap px-4 py-1.5 text-xs font-semibold transition ${
                  currency === curr ? 'bg-[#0B3B6E] text-white' : 'text-[#565E74]'
                }`}
              >
                {curr === 'USD' ? 'USD ($)' : 'HNL (L)'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-[#0F172A]">
                Valor de la propiedad ({code})
              </span>
              <input
                type="number"
                value={displayedPropertyValue}
                onChange={(e) => handlePropertyValueChange(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#C3C6D1] px-3.5 py-2.5 font-mono text-sm tabular-nums outline-none focus:border-[#155EEF]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F172A]">
                Tasa de cambio editable (L por USD)
              </span>
              <input
                type="number"
                step="0.01"
                min="1"
                value={exchangeRate}
                onChange={(e) => setExchangeRate(Math.max(1, Number(e.target.value) || 25.4))}
                className="mt-1.5 w-full rounded-lg border border-[#C3C6D1] px-3.5 py-2.5 font-mono text-sm tabular-nums outline-none focus:border-[#155EEF]"
              />
            </label>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#0F172A]">Prima ({downPaymentPct}%)</span>
              <span className="font-mono text-[#0B3B6E]">
                {symbol}
                {formatNumber(Math.round(result.downPayment))}
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={40}
              step={5}
              value={downPaymentPct}
              onChange={(e) => setDownPaymentPct(Number(e.target.value))}
              className="mt-2 w-full accent-[#155EEF]"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-[#565E74]">
              <span>10%</span>
              <span>20%</span>
              <span>30%</span>
              <span>40%</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#0F172A]">Plazo de financiamiento</span>
              <span className="font-mono text-[#0B3B6E]">{years} años ({years * 12} cuotas)</span>
            </div>
            <input
              type="range"
              min={5}
              max={25}
              step={5}
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
              className="mt-2 w-full accent-[#155EEF]"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-[#565E74]">
              <span>5 años</span>
              <span>10</span>
              <span>15</span>
              <span>20</span>
              <span>25 años</span>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#0F172A]">
              Tasa de interés anual (%)
            </span>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAnnualRate(9.5)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition ${
                  annualRate === 9.5
                    ? 'bg-[#0B3B6E] text-white'
                    : 'border border-[#DFE2ED] bg-[#F8FAFC] text-[#0B3B6E] hover:bg-[#DBE1FF]'
                }`}
              >
                9.5% Preferencial
              </button>
              <button
                type="button"
                onClick={() => setAnnualRate(11.5)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition ${
                  annualRate === 11.5
                    ? 'bg-[#0B3B6E] text-white'
                    : 'border border-[#DFE2ED] bg-[#F8FAFC] text-[#0B3B6E] hover:bg-[#DBE1FF]'
                }`}
              >
                11.5% Banca Privada
              </button>
              <input
                type="number"
                step="0.1"
                min="1"
                max="30"
                value={annualRate}
                onChange={(e) => setAnnualRate(Math.max(0.5, Number(e.target.value) || 0))}
                className="w-24 rounded-lg border border-[#C3C6D1] px-3 py-1.5 font-mono text-sm tabular-nums outline-none focus:border-[#155EEF]"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl border border-[#DFE2ED] bg-[#F8FAFC] p-6 sm:p-8">
        <div>
          <div className="rounded-xl bg-[#0B3B6E] p-6 text-white">
            <p className="text-xs font-medium text-blue-100">Cuota mensual estimada</p>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums">
              {symbol}
              {formatNumber(Math.round(result.monthly))} {code}
            </p>
            <p className="mt-1 font-mono text-xs text-blue-200">
              Equivalente:{' '}
              {currency === 'USD'
                ? `L ${formatNumber(Math.round(result.monthly * exchangeRate))}`
                : `$${formatNumber(Math.round(result.monthly / exchangeRate))} USD`}{' '}
              / mes
            </p>
          </div>

          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-[#DFE2ED] pb-2.5">
              <dt className="text-[#565E74]">Prima inicial ({downPaymentPct}%)</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#0F172A]">
                {symbol}
                {formatNumber(Math.round(result.downPayment))}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#DFE2ED] pb-2.5">
              <dt className="text-[#565E74]">Monto a financiar</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#0F172A]">
                {symbol}
                {formatNumber(Math.round(result.principal))}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#DFE2ED] pb-2.5">
              <dt className="text-[#565E74]">Intereses totales ({years} años)</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#0F172A]">
                {symbol}
                {formatNumber(Math.round(result.totalInterest))}
              </dd>
            </div>
            <div className="flex items-center justify-between pt-1">
              <dt className="font-semibold text-[#0F172A]">Total estimado a pagar</dt>
              <dd className="font-mono font-bold tabular-nums text-[#0B3B6E]">
                {symbol}
                {formatNumber(Math.round(result.totalPaid))}
              </dd>
            </div>
          </dl>

          <div className="mt-6">
            <div className="flex h-3 overflow-hidden rounded-full bg-[#DBE1FF]">
              <div className="bg-[#0B3B6E]" style={{ width: `${principalPct}%` }} />
              <div className="bg-[#155EEF]" style={{ width: `${100 - principalPct}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-[#565E74]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#0B3B6E]" />
                Capital ({principalPct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#155EEF]" />
                Intereses ({100 - principalPct}%)
              </span>
            </div>
          </div>
        </div>

        <p className="mt-6 text-[11px] leading-relaxed text-[#565E74]">
          * Valores estrictamente referenciales. No incluyen seguros de vida/daños ni comisiones bancarias de cierre.
        </p>
      </div>
    </div>
  );
};

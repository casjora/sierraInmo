import React from 'react';
import { Link } from 'react-router-dom';
import { MortgageCalculator } from '../components/MortgageCalculator';

export const CalculatorPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      <p className="text-xs font-medium text-[#565E74]">
        <Link to="/" className="hover:text-[#0B3B6E]">
          Inicio
        </Link>{' '}
        / <span className="font-semibold text-[#0B3B6E]">Calculadora</span>
      </p>

      <div className="mb-8 mt-3">
        <h1 className="font-display text-3xl font-bold text-[#0F172A]">
          Calculadora Hipotecaria HN
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#565E74]">
          Estima tu cuota mensual en dólares (USD) o lempiras (HNL) con tasa de cambio editable
          (25.40 por defecto), prima de 10% a 40%, plazo de 5 a 25 años y tasas preferenciales de
          referencia en Honduras.
        </p>
      </div>

      <MortgageCalculator />
    </div>
  );
};

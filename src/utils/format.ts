import { AGENT_CONFIG } from '../lib/supabase';

export const formatUSD = (value: number): string =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);

export const formatHNL = (usdValue: number, rate: number): string => {
  const hnl = Math.round(usdValue * rate);
  return `L ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(hnl)}`;
};

export const formatNumber = (value: number): string =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value);

export const calculateMortgage = (
  propertyValue: number,
  downPaymentPct: number,
  years: number,
  annualRatePct: number
) => {
  const downPayment = (propertyValue * downPaymentPct) / 100;
  const principal = Math.max(0, propertyValue - downPayment);
  const monthlyRate = annualRatePct / 100 / 12;
  const totalMonths = years * 12;

  if (monthlyRate === 0) {
    const monthly = totalMonths > 0 ? principal / totalMonths : 0;
    return { downPayment, principal, monthly, totalPaid: principal, totalInterest: 0 };
  }

  const factor = Math.pow(1 + monthlyRate, totalMonths);
  const monthly = principal * ((monthlyRate * factor) / (factor - 1));
  const totalPaid = monthly * totalMonths;
  const totalInterest = totalPaid - principal;

  return { downPayment, principal, monthly, totalPaid, totalInterest };
};

export const WHATSAPP_NUMBER = AGENT_CONFIG.whatsapp;

export const buildWhatsAppUrl = (message: string, overrideNumber?: string) => {
  const digits = (overrideNumber || WHATSAPP_NUMBER).replace(/\D/g, '') || '50498451200';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
};

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin (Creador)',
  dueno: 'Dueño y Agente Principal',
  agente: 'Asesor Inmobiliario',
  usuario: 'Cliente',
};

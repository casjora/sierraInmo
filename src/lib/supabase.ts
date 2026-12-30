import { createClient, SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

const isPlaceholder = (value: string) =>
  !value ||
  value.includes('tu-proyecto.supabase.co') ||
  value.includes('tu_anon_key_publica') ||
  value.includes('MY_SUPABASE');

const hasValidUrl = (() => {
  if (isPlaceholder(rawUrl)) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
})();

export const isSupabaseConfigured = hasValidUrl && !isPlaceholder(rawAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

const sanitizedWhatsapp = (
  (import.meta.env.VITE_AGENT_WHATSAPP as string | undefined) || '50498451200'
).replace(/\D/g, '');

export const AGENT_CONFIG = {
  whatsapp: sanitizedWhatsapp || '50498451200',
  name: (import.meta.env.VITE_AGENT_NAME as string | undefined)?.trim() || 'Luis López',
  siteUrl:
    (import.meta.env.VITE_SITE_URL as string | undefined)?.trim() ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://sierrainmobiliaria.hn'),
};

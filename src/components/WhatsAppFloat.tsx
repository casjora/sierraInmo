import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AGENT_CONFIG } from '../lib/supabase';
import { buildWhatsAppUrl } from '../utils/format';

export const WhatsAppFloat: React.FC = () => {
  const { compareIds } = useApp();
  const url = buildWhatsAppUrl(
    `Hola ${AGENT_CONFIG.name} / Sierra Consultoría Inmobiliaria, me gustaría recibir asesoría sobre una propiedad en Honduras.`
  );

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label="Contactar por WhatsApp"
      className={`fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-[#25D366]/35 transition-all duration-150 hover:scale-105 hover:brightness-95 active:scale-95 ${
        compareIds.length > 0 ? 'bottom-20 sm:bottom-20' : 'bottom-5'
      }`}
    >
      <MessageCircle className="h-7 w-7 fill-white/15" strokeWidth={2.2} />
    </a>
  );
};

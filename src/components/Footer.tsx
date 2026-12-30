import React from 'react';
import { Link } from 'react-router-dom';
import { SierraLogo } from './SierraLogo';
import { useApp } from '../context/AppContext';

export const Footer: React.FC = () => {
  const { setAuthModalOpen } = useApp();

  return (
    <footer className="border-t border-[#DFE2ED] bg-white">
      <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <SierraLogo compact />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#565E74]">
            Sierra Consultoría Inmobiliaria (MBA Sierra Inmobiliaria). Asesoría residencial,
            comercial y corporativa en Honduras.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-[#0F172A]">Oficina</h4>
          <p className="mt-3 text-sm leading-relaxed text-[#565E74]">
            Blvd. Morazán, Torre Corporativa Piso 6,
            <br />
            Tegucigalpa, Honduras
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-[#0F172A]">Teléfono</h4>
          <div className="mt-3 space-y-1 font-mono text-[13px] text-[#565E74]">
            <p>+504 2239-4800</p>
            <p>+504 9845-1200</p>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-[#0F172A]">Correo y Acceso</h4>
          <a
            href="mailto:contacto@sierrainmobiliaria.hn"
            className="mt-3 block text-sm font-medium text-[#155EEF] hover:underline"
          >
            contacto@sierrainmobiliaria.hn
          </a>
          <p className="mt-1 text-sm text-[#565E74]">Lun — Sáb · 8:00 a.m. — 6:00 p.m.</p>
          <div className="mt-3 flex flex-wrap gap-3 text-xs font-medium text-[#565E74]">
            <Link to="/panel" className="hover:text-[#0B3B6E]">
              Panel de citas
            </Link>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="hover:text-[#0B3B6E]"
            >
              Cambiar rol
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-[#DFE2ED] bg-[#F8FAFC] py-4">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-2 px-4 text-xs text-[#565E74] sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} Sierra Consultoría Inmobiliaria. Todos los derechos reservados.</p>
          <p>Dirigido por Luis López · Honduras</p>
        </div>
      </div>
    </footer>
  );
};

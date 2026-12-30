import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, ShieldCheck, UserCircle2, X } from 'lucide-react';
import { SierraLogo } from './SierraLogo';
import { useApp } from '../context/AppContext';

export const Navbar: React.FC = () => {
  const { setOwnerModalOpen, currentUser, setAuthModalOpen } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: 'Inicio', end: true },
    { to: '/propiedades', label: 'Propiedades' },
    { to: '/busquedas', label: 'Publica tu Búsqueda' },
    { to: '/calculadora', label: 'Calculadora' },
  ];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
      isActive ? 'text-[#0B3B6E] font-semibold' : 'text-[#565E74] hover:text-[#0B3B6E]'
    }`;

  return (
    <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-[#DFE2ED] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-6 px-4 sm:px-6">
        <Link to="/" className="shrink-0">
          <SierraLogo />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-3 md:flex">
          <button
            type="button"
            onClick={() => (currentUser ? navigate('/panel') : setAuthModalOpen(true))}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#DFE2ED] px-3.5 py-2 text-xs font-semibold text-[#0B3B6E] transition hover:bg-[#F8FAFC]"
            title="Panel de citas y roles"
          >
            {currentUser ? (
              <>
                <ShieldCheck className="h-3.5 w-3.5 text-[#155EEF]" />
                <span>{currentUser.name.split(' ')[0]}</span>
              </>
            ) : (
              <>
                <UserCircle2 className="h-4 w-4 text-[#565E74]" />
                <span>Acceso</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setOwnerModalOpen(true)}
            className="shrink-0 whitespace-nowrap rounded-full bg-[#155EEF] px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-white shadow-sm transition duration-150 hover:bg-[#104BC2] active:scale-[0.98]"
          >
            ¿Necesitas vender o alquilar?
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#DFE2ED] text-[#0F172A] lg:hidden"
          aria-label="Abrir menú"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-b border-[#DFE2ED] bg-white px-4 pb-5 pt-3 shadow-lg lg:hidden">
          <div className="flex flex-col gap-3">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={linkClass}
              >
                {item.label}
              </NavLink>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                if (currentUser) navigate('/panel');
                else setAuthModalOpen(true);
              }}
              className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg border border-[#DFE2ED] px-4 py-2.5 text-sm font-semibold text-[#0B3B6E]"
            >
              <UserCircle2 className="h-4 w-4" />
              {currentUser ? `Panel (${currentUser.name.split(' ')[0]})` : 'Acceso Admin / Agente'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setOwnerModalOpen(true);
              }}
              className="rounded-full bg-[#155EEF] px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-white"
            >
              ¿Necesitas vender o alquilar?
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Shield, UserCheck, Users, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';

export const AuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen, loginAsRole, currentUser, logout } = useApp();
  const navigate = useNavigate();

  if (!authModalOpen) return null;

  const roles: { role: UserRole; label: string; desc: string; icon: React.ReactNode }[] = [
    {
      role: 'admin',
      label: 'Admin (Creador)',
      desc: 'Control total del sistema, usuarios, agentes, propiedades y citas.',
      icon: <Shield className="h-5 w-5 text-[#155EEF]" />,
    },
    {
      role: 'dueno',
      label: 'Dueño · Luis López',
      desc: 'Agente principal: gestiona citas, captaciones y agrega nuevos agentes.',
      icon: <Crown className="h-5 w-5 text-[#0B3B6E]" />,
    },
    {
      role: 'agente',
      label: 'Agente · Andrea Mejía',
      desc: 'Visualiza y confirma únicamente las visitas asignadas.',
      icon: <Users className="h-5 w-5 text-emerald-600" />,
    },
    {
      role: 'usuario',
      label: 'Usuario / Cliente',
      desc: 'Consulta el historial de sus propias citas agendadas.',
      icon: <UserCheck className="h-5 w-5 text-[#565E74]" />,
    },
  ];

  const handleSelect = (role: UserRole) => {
    loginAsRole(role);
    navigate('/panel');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={() => setAuthModalOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Acceso por roles (Modo Demo)
            </h2>
            <p className="mt-1 text-xs text-[#565E74]">
              Selecciona un rol para ingresar al panel de citas y administración.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DFE2ED] text-[#565E74]"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          {roles.map((r) => (
            <button
              key={r.role}
              type="button"
              onClick={() => handleSelect(r.role)}
              className={`flex w-full items-center gap-3.5 rounded-xl border p-3.5 text-left transition hover:border-[#155EEF] hover:bg-[#F8FAFC] ${
                currentUser?.role === r.role ? 'border-[#155EEF] bg-[#DBE1FF]/35' : 'border-[#DFE2ED]'
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F8FAFC]">
                {r.icon}
              </div>
              <div>
                <p className="font-display text-sm font-semibold text-[#0F172A]">{r.label}</p>
                <p className="text-xs text-[#565E74]">{r.desc}</p>
              </div>
            </button>
          ))}
        </div>

        {currentUser && (
          <div className="mt-4 flex items-center justify-between border-t border-[#DFE2ED] pt-4 text-xs">
            <span className="text-[#565E74]">
              Sesión activa: <strong>{currentUser.name}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                logout();
                setAuthModalOpen(false);
              }}
              className="font-semibold text-[#BA1A1A] hover:underline"
            >
              Cerrar sesión
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Crown, Loader2, Lock, Shield, UserCheck, Users, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { UserRole } from '../types';

export const AuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen, loginAsRole, currentUser, logout } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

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

  const handleClose = () => {
    setAuthError(null);
    setPassword('');
    setSubmitting(false);
    setAuthModalOpen(false);
  };

  const handleSelectRole = (role: UserRole) => {
    loginAsRole(role);
    navigate('/panel');
  };

  const handleSupabaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthError(null);

    if (!email.trim() || !password) {
      setAuthError('Ingresa tu correo electrónico y contraseña.');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setSubmitting(false);

    if (error) {
      setAuthError('Credenciales inválidas. Verifica tu correo y contraseña de asesor.');
      return;
    }

    setPassword('');
    setAuthModalOpen(false);
    navigate('/panel');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {isSupabaseConfigured && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DBE1FF] text-[#0B3B6E]">
                <Lock className="h-5 w-5" />
              </div>
            )}
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                {isSupabaseConfigured ? 'Acceso para asesores' : 'Acceso por roles (Modo Demo)'}
              </h2>
              <p className="mt-1 text-xs text-[#565E74]">
                {isSupabaseConfigured
                  ? 'Inicia sesión con tu cuenta registrada en Supabase Auth para administrar el portal.'
                  : 'Selecciona un rol para ingresar al panel de citas y administración.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DFE2ED] text-[#565E74]"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isSupabaseConfigured ? (
          <form onSubmit={handleSupabaseLogin} className="mt-5 space-y-4">
            <label className="block">
              <span className="text-xs font-semibold text-[#0F172A]">Correo electrónico</span>
              <input
                required
                type="email"
                autoComplete="email"
                placeholder="asesor@sierra.hn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#C3C6D1] px-3 py-2.5 text-sm outline-none focus:border-[#155EEF]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#0F172A]">Contraseña</span>
              <input
                required
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#C3C6D1] px-3 py-2.5 text-sm outline-none focus:border-[#155EEF]"
              />
            </label>

            {authError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B3B6E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#082C54] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Verificando acceso...' : 'Iniciar sesión'}
            </button>
          </form>
        ) : (
          <div className="mt-5 space-y-2.5">
            {roles.map((r) => (
              <button
                key={r.role}
                type="button"
                onClick={() => handleSelectRole(r.role)}
                className={`flex w-full items-center gap-3.5 rounded-xl border p-3.5 text-left transition hover:border-[#155EEF] hover:bg-[#F8FAFC] ${
                  currentUser?.role === r.role
                    ? 'border-[#155EEF] bg-[#DBE1FF]/35'
                    : 'border-[#DFE2ED]'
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
        )}

        {currentUser && (
          <div className="mt-4 flex items-center justify-between border-t border-[#DFE2ED] pt-4 text-xs">
            <span className="text-[#565E74]">
              Sesión activa: <strong>{currentUser.name}</strong>
            </span>
            <button
              type="button"
              onClick={async () => {
                await logout();
                handleClose();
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

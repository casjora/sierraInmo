import React, { useState } from 'react';
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Loader2,
  LogOut,
  Plus,
  ShieldCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { SupabaseAdminDashboard } from '../components/admin/SupabaseAdminDashboard';
import { useApp } from '../context/AppContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { ROLE_LABELS, formatUSD } from '../utils/format';

export const PanelPage: React.FC = () => {
  const {
    currentUser,
    authSession,
    authReady,
    setAuthModalOpen,
    logout,
    appointments,
    updateAppointmentStatus,
    users,
    addAgent,
    ownerLeads,
    getAgentById,
    properties,
  } = useApp();

  const [tab, setTab] = useState<'citas' | 'agentes' | 'captaciones'>('citas');
  const [newAgent, setNewAgent] = useState({
    name: '',
    email: '',
    phone: '',
    title: 'Asesor Inmobiliario',
  });

  if (!authReady) {
    return (
      <div className="mx-auto flex max-w-xl items-center justify-center gap-2 px-4 py-24 text-sm text-[#565E74]">
        <Loader2 className="h-5 w-5 animate-spin text-[#155EEF]" />
        Verificando sesión...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DBE1FF] text-[#0B3B6E]">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-[#0F172A]">
          {isSupabaseConfigured
            ? 'Panel de Administración'
            : 'Panel de Citas y Administración'}
        </h1>
        <p className="mt-2 text-sm text-[#565E74]">
          {isSupabaseConfigured
            ? 'Inicia sesión con tu cuenta de asesor registrada en Supabase Auth para gestionar citas, solicitudes, propiedades y horarios.'
            : 'Inicia sesión con un rol demo (Admin Creador, Dueño Luis López, Agente o Usuario) para gestionar citas y equipo comercial.'}
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="mt-6 rounded-lg bg-[#0B3B6E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#082C54]"
        >
          {isSupabaseConfigured ? 'Iniciar sesión como asesor' : 'Seleccionar rol e ingresar'}
        </button>
      </div>
    );
  }

  if (isSupabaseConfigured && authSession) {
    return <SupabaseAdminDashboard />;
  }

  const canManageTeam = currentUser.role === 'admin' || currentUser.role === 'dueno';

  const visibleAppointments = appointments.filter((apt) => {
    if (currentUser.role === 'admin' || currentUser.role === 'dueno') return true;
    if (currentUser.role === 'agente') return apt.agentId === currentUser.id;
    return apt.clientUserId === currentUser.id || apt.clientEmail === currentUser.email;
  });

  const handleAddAgent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgent.name.trim() || !newAgent.email.trim()) return;
    addAgent(newAgent);
    setNewAgent({ name: '', email: '', phone: '', title: 'Asesor Inmobiliario' });
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DFE2ED] bg-[#F8FAFC] p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DBE1FF] px-3 py-0.5 text-xs font-semibold text-[#0B3B6E]">
            <ShieldCheck className="h-3.5 w-3.5" />
            {ROLE_LABELS[currentUser.role]}
          </span>
          <h1 className="mt-2 font-display text-2xl font-bold text-[#0F172A]">
            Hola, {currentUser.name}
          </h1>
          <p className="text-sm text-[#565E74]">
            Sierra Consultoría Inmobiliaria · Gestión de agenda, visitas y equipo
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="whitespace-nowrap rounded-lg border border-[#C3C6D1] bg-white px-4 py-2 text-xs font-semibold text-[#0B3B6E] hover:bg-slate-50"
          >
            Cambiar rol
          </button>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DFE2ED] bg-white px-4 py-2 text-xs font-semibold text-[#BA1A1A] hover:bg-red-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Salir
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#DFE2ED] bg-white p-5">
          <p className="text-xs font-medium text-[#565E74]">Citas visibles</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums text-[#0B3B6E]">
            {visibleAppointments.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#DFE2ED] bg-white p-5">
          <p className="text-xs font-medium text-[#565E74]">Propiedades activas</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums text-[#0F172A]">
            {properties.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#DFE2ED] bg-white p-5">
          <p className="text-xs font-medium text-[#565E74]">
            {canManageTeam ? 'Asesores y usuarios' : 'Estado de cuenta'}
          </p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums text-[#155EEF]">
            {canManageTeam ? users.length : 'Activa'}
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-2 border-b border-[#DFE2ED] pb-3">
        <button
          type="button"
          onClick={() => setTab('citas')}
          className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${
            tab === 'citas' ? 'bg-[#0B3B6E] text-white' : 'text-[#565E74] hover:bg-[#F8FAFC]'
          }`}
        >
          <CalendarDays className="h-4 w-4" />
          Agenda de citas ({visibleAppointments.length})
        </button>

        {canManageTeam && (
          <>
            <button
              type="button"
              onClick={() => setTab('agentes')}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${
                tab === 'agentes' ? 'bg-[#0B3B6E] text-white' : 'text-[#565E74] hover:bg-[#F8FAFC]'
              }`}
            >
              <Users className="h-4 w-4" />
              Equipo y roles ({users.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('captaciones')}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${
                tab === 'captaciones'
                  ? 'bg-[#0B3B6E] text-white'
                  : 'text-[#565E74] hover:bg-[#F8FAFC]'
              }`}
            >
              <Building2 className="h-4 w-4" />
              Captaciones ({ownerLeads.length})
            </button>
          </>
        )}
      </div>

      {tab === 'citas' && (
        <div className="mt-6 space-y-3">
          {visibleAppointments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#C3C6D1] p-10 text-center text-sm text-[#565E74]">
              No hay citas registradas para este rol todavía.
            </div>
          ) : (
            visibleAppointments.map((apt) => {
              const agent = getAgentById(apt.agentId);
              return (
                <div
                  key={apt.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DFE2ED] bg-white p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-[#DFE2ED] bg-[#F8FAFC] px-2 py-0.5 font-mono text-xs">
                        {apt.propertyCode}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          apt.status === 'Confirmada'
                            ? 'bg-emerald-100 text-emerald-700'
                            : apt.status === 'Cancelada'
                            ? 'bg-red-100 text-red-700'
                            : apt.status === 'Completada'
                            ? 'bg-[#DBE1FF] text-[#0B3B6E]'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {apt.status}
                      </span>
                      <span className="text-xs text-[#565E74]">{apt.modality}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-bold text-[#0F172A]">
                      {apt.propertyTitle}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#565E74]">
                      Cliente: <strong>{apt.clientName}</strong> ({apt.clientPhone}) · Asesor:{' '}
                      <strong>{agent.name}</strong>
                    </p>
                    {apt.notes && (
                      <p className="mt-1 text-xs italic text-[#565E74]">"{apt.notes}"</p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <div className="text-right font-mono text-xs">
                      <p className="font-semibold text-[#0B3B6E]">{apt.dateLabel}</p>
                      <p className="text-[#565E74]">{apt.timeSlot}</p>
                    </div>
                    {currentUser.role !== 'usuario' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => updateAppointmentStatus(apt.id, 'Confirmada')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => updateAppointmentStatus(apt.id, 'Cancelada')}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancelar
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'agentes' && canManageTeam && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="space-y-3">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#DFE2ED] bg-white p-4"
              >
                <div>
                  <p className="font-display text-sm font-bold text-[#0F172A]">{u.name}</p>
                  <p className="text-xs text-[#565E74]">
                    {u.email} · {u.phone}
                  </p>
                  <p className="mt-0.5 text-xs text-[#0B3B6E]">{u.title}</p>
                </div>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#0B3B6E] ring-1 ring-[#DFE2ED]">
                  {ROLE_LABELS[u.role]}
                </span>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddAgent}
            className="h-fit rounded-2xl border border-[#DFE2ED] bg-[#F8FAFC] p-5"
          >
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0F172A]">
              <UserPlus className="h-4 w-4 text-[#155EEF]" />
              Agregar nuevo agente
            </h3>
            <div className="mt-4 space-y-3">
              <input
                required
                type="text"
                placeholder="Nombre completo"
                value={newAgent.name}
                onChange={(e) => setNewAgent({ ...newAgent, name: e.target.value })}
                className="w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
              />
              <input
                required
                type="email"
                placeholder="Correo electrónico"
                value={newAgent.email}
                onChange={(e) => setNewAgent({ ...newAgent, email: e.target.value })}
                className="w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
              />
              <input
                required
                type="tel"
                placeholder="+504 9900-0000"
                value={newAgent.phone}
                onChange={(e) => setNewAgent({ ...newAgent, phone: e.target.value })}
                className="w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Especialidad / Zona"
                value={newAgent.title}
                onChange={(e) => setNewAgent({ ...newAgent, title: e.target.value })}
                className="w-full rounded-lg border border-[#C3C6D1] bg-white px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#155EEF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#104BC2]"
              >
                <Plus className="h-4 w-4" />
                Registrar agente
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'captaciones' && canManageTeam && (
        <div className="mt-6 space-y-3">
          {ownerLeads.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#C3C6D1] p-10 text-center text-sm text-[#565E74]">
              Aún no hay solicitudes de propietarios enviadas desde "¿NECESITAS VENDER O ALQUILAR?".
            </div>
          ) : (
            ownerLeads.map((lead) => (
              <div
                key={lead.id}
                className="rounded-xl border border-[#DFE2ED] bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-[#DBE1FF] px-3 py-0.5 text-xs font-semibold text-[#0B3B6E]">
                    {lead.transaction} · {lead.category} · {lead.city}
                  </span>
                  <span className="font-mono text-xs text-[#565E74]">{lead.createdAt}</span>
                </div>
                <p className="mt-2 font-display text-sm font-bold text-[#0F172A]">
                  {lead.ownerName} — {lead.phone} · {lead.email}
                </p>
                {lead.estimatedPriceUSD && (
                  <p className="mt-0.5 font-mono text-xs font-semibold text-[#0B3B6E]">
                    Valor estimado: {formatUSD(lead.estimatedPriceUSD)} USD
                  </p>
                )}
                <p className="mt-2 text-sm text-[#565E74]">{lead.description}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

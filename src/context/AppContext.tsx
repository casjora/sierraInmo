import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  Appointment,
  BuyerRequest,
  OwnerLead,
  Property,
  User,
  UserRole,
} from '../types';
import { INITIAL_PROPERTIES } from '../data/properties';
import { INITIAL_REQUESTS } from '../data/requests';
import { INITIAL_APPOINTMENTS, INITIAL_USERS } from '../data/users';

interface AppContextValue {
  properties: Property[];
  requests: BuyerRequest[];
  users: User[];
  appointments: Appointment[];
  ownerLeads: OwnerLead[];
  currentUser: User | null;
  exchangeRate: number;
  setExchangeRate: (rate: number) => void;

  // Comparison (max 3)
  compareIds: string[];
  toggleCompare: (id: string) => void;
  clearCompare: () => void;
  compareModalOpen: boolean;
  setCompareModalOpen: (open: boolean) => void;

  // Modals
  scheduleProperty: Property | null;
  openScheduleModal: (property: Property) => void;
  closeScheduleModal: () => void;
  ownerModalOpen: boolean;
  setOwnerModalOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;

  // Actions
  loginAsRole: (role: UserRole) => void;
  loginWithEmail: (email: string) => boolean;
  logout: () => void;
  addAppointment: (apt: Omit<Appointment, 'id' | 'createdAt' | 'status'>) => Appointment;
  updateAppointmentStatus: (id: string, status: Appointment['status']) => void;
  addBuyerRequest: (req: Omit<BuyerRequest, 'id' | 'createdAt'>) => void;
  addOwnerLead: (lead: Omit<OwnerLead, 'id' | 'createdAt'>) => void;
  addAgent: (agent: { name: string; email: string; phone: string; title: string }) => void;
  addProperty: (prop: Omit<Property, 'id' | 'slug' | 'publishedAt'>) => void;
  getAgentById: (id: string) => User;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const STORAGE_KEYS = {
  users: 'sierra_users_v1',
  appointments: 'sierra_appointments_v1',
  requests: 'sierra_requests_v1',
  leads: 'sierra_leads_v1',
  properties: 'sierra_properties_v1',
  currentUser: 'sierra_current_user_v1',
  rate: 'sierra_rate_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [properties, setProperties] = useState<Property[]>(() =>
    loadFromStorage(STORAGE_KEYS.properties, INITIAL_PROPERTIES)
  );
  const [requests, setRequests] = useState<BuyerRequest[]>(() =>
    loadFromStorage(STORAGE_KEYS.requests, INITIAL_REQUESTS)
  );
  const [users, setUsers] = useState<User[]>(() =>
    loadFromStorage(STORAGE_KEYS.users, INITIAL_USERS)
  );
  const [appointments, setAppointments] = useState<Appointment[]>(() =>
    loadFromStorage(STORAGE_KEYS.appointments, INITIAL_APPOINTMENTS)
  );
  const [ownerLeads, setOwnerLeads] = useState<OwnerLead[]>(() =>
    loadFromStorage(STORAGE_KEYS.leads, [])
  );
  const [currentUser, setCurrentUser] = useState<User | null>(() =>
    loadFromStorage(STORAGE_KEYS.currentUser, null)
  );
  const [exchangeRate, setExchangeRate] = useState<number>(() =>
    loadFromStorage(STORAGE_KEYS.rate, 25.4)
  );

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [scheduleProperty, setScheduleProperty] = useState<Property | null>(null);
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  }, [users]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.appointments, JSON.stringify(appointments));
  }, [appointments]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.requests, JSON.stringify(requests));
  }, [requests]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.leads, JSON.stringify(ownerLeads));
  }, [ownerLeads]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.properties, JSON.stringify(properties));
  }, [properties]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(currentUser));
  }, [currentUser]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.rate, JSON.stringify(exchangeRate));
  }, [exchangeRate]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const clearCompare = () => {
    setCompareIds([]);
    setCompareModalOpen(false);
  };

  const loginAsRole = (role: UserRole) => {
    const found = users.find((u) => u.role === role);
    if (found) {
      setCurrentUser(found);
      setAuthModalOpen(false);
    }
  };

  const loginWithEmail = (email: string) => {
    const found = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (found) {
      setCurrentUser(found);
      setAuthModalOpen(false);
      return true;
    }
    return false;
  };

  const logout = () => setCurrentUser(null);

  const addAppointment = (apt: Omit<Appointment, 'id' | 'createdAt' | 'status'>) => {
    const newApt: Appointment = {
      ...apt,
      id: `apt-${Date.now()}`,
      status: 'Confirmada',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setAppointments((prev) => [newApt, ...prev]);
    return newApt;
  };

  const updateAppointmentStatus = (id: string, status: Appointment['status']) => {
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
  };

  const addBuyerRequest = (req: Omit<BuyerRequest, 'id' | 'createdAt'>) => {
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const now = new Date();
    const dateStr = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
    const newReq: BuyerRequest = {
      ...req,
      id: `req-${Date.now()}`,
      createdAt: dateStr,
    };
    setRequests((prev) => [newReq, ...prev]);
  };

  const addOwnerLead = (lead: Omit<OwnerLead, 'id' | 'createdAt'>) => {
    const newLead: OwnerLead = {
      ...lead,
      id: `lead-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setOwnerLeads((prev) => [newLead, ...prev]);
  };

  const addAgent = (agent: { name: string; email: string; phone: string; title: string }) => {
    const newUser: User = {
      id: `usr-agente-${Date.now()}`,
      name: agent.name,
      email: agent.email,
      phone: agent.phone,
      title: agent.title || 'Asesor Inmobiliario',
      role: 'agente',
      avatar: 'https://images.unsplash.com/photo-1688120320226-a73ed520c8b7?auto=format&fit=crop&w=400&q=80',
      active: true,
    };
    setUsers((prev) => [...prev, newUser]);
  };

  const addProperty = (prop: Omit<Property, 'id' | 'slug' | 'publishedAt'>) => {
    const slug = `${prop.title}-${prop.code}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const newProp: Property = {
      ...prop,
      id: `prop-${Date.now()}`,
      slug,
      publishedAt: new Date().toISOString().slice(0, 10),
    };
    setProperties((prev) => [newProp, ...prev]);
  };

  const getAgentById = (id: string) =>
    users.find((u) => u.id === id) ||
    users.find((u) => u.role === 'dueno') ||
    INITIAL_USERS[1];

  return (
    <AppContext.Provider
      value={{
        properties,
        requests,
        users,
        appointments,
        ownerLeads,
        currentUser,
        exchangeRate,
        setExchangeRate,
        compareIds,
        toggleCompare,
        clearCompare,
        compareModalOpen,
        setCompareModalOpen,
        scheduleProperty,
        openScheduleModal: (p) => setScheduleProperty(p),
        closeScheduleModal: () => setScheduleProperty(null),
        ownerModalOpen,
        setOwnerModalOpen,
        authModalOpen,
        setAuthModalOpen,
        loginAsRole,
        loginWithEmail,
        logout,
        addAppointment,
        updateAppointmentStatus,
        addBuyerRequest,
        addOwnerLead,
        addAgent,
        addProperty,
        getAgentById,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
};

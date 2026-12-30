export type TransactionType = 'Venta' | 'Alquiler';

export type PropertyCategory =
  | 'Casa'
  | 'Apartamento'
  | 'Oficina'
  | 'Local'
  | 'Bodega'
  | 'Terreno';

export type UserRole = 'admin' | 'dueno' | 'agente' | 'usuario';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  title: string;
  avatar?: string;
  active: boolean;
}

export interface Property {
  id: string;
  code: string;
  slug: string;
  title: string;
  transaction: TransactionType;
  category: PropertyCategory;
  priceUSD: number;
  priceHNL?: number | null;
  city: string;
  neighborhood: string;
  address: string;
  bedrooms: number;
  bathrooms: number;
  parking: number;
  areaValue: number;
  areaUnit: 'm²' | 'v²';
  topography?: string;
  images: string[];
  description: string;
  features: string[];
  agentId: string;
  featured: boolean;
  isActive?: boolean;
  publishedAt: string;
}

export interface BuyerRequest {
  id: string;
  title: string;
  transaction: TransactionType;
  category: PropertyCategory;
  city: string;
  budgetUSD: number;
  budgetText?: string;
  description: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  createdAt: string;
}

export interface Appointment {
  id: string;
  propertyId: string;
  propertyCode: string;
  propertyTitle: string;
  agentId: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  clientUserId?: string;
  dateISO: string;
  dateLabel: string;
  timeSlot: string;
  modality: 'Presencial' | 'Videollamada';
  status: 'Pendiente' | 'Confirmada' | 'Completada' | 'Cancelada';
  notes?: string;
  createdAt: string;
}

export interface OwnerLead {
  id: string;
  ownerName: string;
  phone: string;
  email: string;
  transaction: TransactionType;
  category: PropertyCategory;
  city: string;
  estimatedPriceUSD?: number;
  description: string;
  createdAt: string;
}

export interface AgentScheduleRow {
  id?: string;
  day_of_week: number; // 0=Dom .. 6=Sáb
  start_time: string; // HH:MM or HH:MM:SS
  end_time: string;
  slot_interval_minutes: number;
  is_active: boolean;
}

export interface BlockedSlotRow {
  id: string;
  block_date: string; // YYYY-MM-DD
  start_time: string | null; // null = full day
  reason: string | null;
  created_at?: string;
}

export interface AdminAppointmentRow {
  id: string;
  property_id: string;
  client_name: string;
  client_phone: string;
  client_email: string | null;
  visit_type: 'presencial' | 'virtual';
  appointment_date: string;
  start_time: string;
  notes: string | null;
  status: 'confirmada' | 'cancelada' | 'completada';
  created_at: string;
  properties?: {
    code: string;
    title: string;
    city: string;
    zone: string;
  } | null;
}

export interface AdminPropertyRequestRow {
  id: string;
  request_type: 'busqueda' | 'vender_alquilar';
  title: string;
  description: string;
  city: string;
  operation: 'venta' | 'alquiler';
  budget_text: string | null;
  client_name: string;
  client_phone: string;
  client_email: string | null;
  is_approved: boolean;
  created_at: string;
}

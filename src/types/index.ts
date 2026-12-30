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
  publishedAt: string;
}

export interface BuyerRequest {
  id: string;
  title: string;
  transaction: TransactionType;
  category: PropertyCategory;
  city: string;
  budgetUSD: number;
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

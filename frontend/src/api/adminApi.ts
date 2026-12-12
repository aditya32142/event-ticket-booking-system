import { apiRequest } from './client';

export interface AdminOverviewMetricsDTO {
  totalEvents: number;
  upcomingEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  registeredCustomers: number;
  revenue: number;
}

export interface AdminBookingItemDTO {
  id: string;
  seatLabel: string;
  categoryName: string;
  unitPrice: number;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string | null;
}

export interface AdminBookingRecordDTO {
  id: string;
  ticketCode: string;
  tickets: number;
  totalPrice: number;
  status: 'confirmed' | 'cancelled';
  bookedAt: string;
  checkedInAt: string | null;
  customer: {
    id: string;
    name: string;
    email: string;
    username: string | null;
  };
  event: {
    id: string;
    code: string;
    name: string;
    venue: string;
    dateTime: string;
  };
  items: AdminBookingItemDTO[];
}

export interface AdminCustomerRecordDTO {
  id: string;
  name: string;
  email: string;
  username: string | null;
  createdAt: string;
  totalBookings: number;
  confirmedBookings: number;
  totalSpent: number;
}

export interface AdminOverviewResponseDTO {
  metrics: AdminOverviewMetricsDTO;
  recentBookings: AdminBookingRecordDTO[];
}

export function getAdminOverview(): Promise<AdminOverviewResponseDTO> {
  return apiRequest<AdminOverviewResponseDTO>('/admin/overview');
}

export function listAdminBookings(): Promise<AdminBookingRecordDTO[]> {
  return apiRequest<AdminBookingRecordDTO[]>('/admin/bookings');
}

export function listAdminCustomers(): Promise<AdminCustomerRecordDTO[]> {
  return apiRequest<AdminCustomerRecordDTO[]>('/admin/customers');
}

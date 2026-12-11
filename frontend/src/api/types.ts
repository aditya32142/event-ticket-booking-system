export type UserRole = 'user' | 'admin';
export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre';
export type BookingStatus = 'confirmed' | 'cancelled';

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface EventDTO {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  totalSeats: number;
}

export interface BookingEventSummaryDTO {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
}

export interface BookingDTO {
  id: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
  event: BookingEventSummaryDTO;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
  seatsAvailable?: number;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}

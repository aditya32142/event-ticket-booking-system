export type UserRole = 'user' | 'admin';
export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre';
export type BookingStatus = 'confirmed' | 'cancelled';
export type NotificationType = 'BOOKING_CONFIRMED' | 'BOOKING_CANCELLED' | 'EVENT_UPDATED';

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  username?: string | null;
  avatarUrl?: string | null;
  role: UserRole;
}

export interface EventDTO {
  id: string;
  code: string;
  name: string;
  venue: string;
  organizerName?: string;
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
  organizerName?: string;
  category: EventCategory;
  dateTime: string;
}

export interface BookingDTO {
  id: string;
  eventId: string;
  ticketCode?: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  checkedInAt?: string | null;
  canCancel: boolean;
  event: BookingEventSummaryDTO;
}

export interface TicketValidationResultDTO {
  valid: boolean;
  booking: BookingDTO;
  attendee: {
    name: string;
    email: string;
  };
}

export interface NotificationDTO {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  eventId: string | null;
  bookingId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationListDTO {
  notifications: NotificationDTO[];
  unreadCount: number;
}

export interface FollowStateDTO {
  eventIds: string[];
  organizers: string[];
}

export interface AuthProviderConfigDTO {
  googleClientId: string | null;
  emailResetEnabled: boolean;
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

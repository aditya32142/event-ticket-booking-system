export type UserRole = 'user' | 'admin';
export type EventCategory = string;
export type BookingStatus = 'confirmed' | 'cancelled';

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  eventCount: number;
  createdAt: string;
  updatedAt: string;
}
export type NotificationType = 'BOOKING_CONFIRMED' | 'BOOKING_CANCELLED' | 'EVENT_UPDATED';
export type SeatStatus = 'available' | 'booked' | 'blocked';

export interface SeatTierSummaryDTO {
  id: string;
  name: string;
  price: number;
  color: string;
  availableCount: number;
  totalCount: number;
}

export interface EventSeatDTO {
  id: string;
  categoryId: string;
  categoryName: string;
  price: number;
  color: string;
  rowLabel: string;
  seatNumber: number;
  seatLabel: string;
  status: SeatStatus;
}

export interface EventSeatsPayloadDTO {
  event: EventDTO;
  categories: SeatTierSummaryDTO[];
  seats: EventSeatDTO[];
}

export interface AttendeeInput {
  attendeeName: string;
  attendeeEmail?: string;
  attendeePhone?: string | null;
}

export interface SeatSelectionInput extends AttendeeInput {
  seatId: string;
}

export interface BookingTicketDTO {
  id: string;
  seatId: string | null;
  seatLabel: string;
  categoryName: string;
  unitPrice: number;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string | null;
}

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
  startingPrice?: number;
  seatsAvailable: number;
  totalSeats: number;
  hasAssignedSeating?: boolean;
  imageUrl?: string | null;
  seatTiers?: SeatTierSummaryDTO[];
}

export interface BookingEventSummaryDTO {
  id: string;
  code: string;
  name: string;
  venue: string;
  organizerName?: string;
  category: EventCategory;
  dateTime: string;
  imageUrl?: string | null;
  hasAssignedSeating?: boolean;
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
  items?: BookingTicketDTO[];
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

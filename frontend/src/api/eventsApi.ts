import { apiRequest } from './client';
import type {
  BookingDTO,
  EventCategory,
  EventDTO,
  EventSeatsPayloadDTO,
  SeatSelectionInput,
} from './types';

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface CreateEventPayload {
  code: string;
  name: string;
  venue: string;
  organizerName?: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  imageUrl?: string | null;
}

export type UpdateEventPayload = Omit<CreateEventPayload, 'seatsAvailable'> & {
  totalSeats?: number;
};

export function listUpcomingEvents(): Promise<EventDTO[]> {
  return apiRequest<EventDTO[]>('/events');
}

export function searchEvents(filters: EventSearchFilters): Promise<EventDTO[]> {
  const params = new URLSearchParams();
  if (filters.name?.trim()) params.set('name', filters.name.trim());
  if (filters.venue?.trim()) params.set('venue', filters.venue.trim());
  if (filters.category) params.set('category', filters.category);
  if (filters.dateFrom) params.set('dateFrom', new Date(filters.dateFrom).toISOString());
  if (filters.dateTo) params.set('dateTo', new Date(filters.dateTo).toISOString());
  if (filters.minPrice?.trim()) params.set('minPrice', filters.minPrice.trim());
  if (filters.maxPrice?.trim()) params.set('maxPrice', filters.maxPrice.trim());
  const qs = params.toString();
  return apiRequest<EventDTO[]>(qs ? `/events/search?${qs}` : '/events/search');
}

export function createEvent(payload: CreateEventPayload): Promise<EventDTO> {
  return apiRequest<EventDTO>('/events', { method: 'POST', body: payload });
}

export function updateEvent(id: string, payload: UpdateEventPayload): Promise<EventDTO> {
  return apiRequest<EventDTO>(`/events/${id}`, { method: 'PUT', body: payload });
}

export function uploadEventImage(
  dataUrl: string,
  existingUrl?: string | null,
): Promise<{ imageUrl: string | null; publicId: string | null; fallback: boolean; warning?: string }> {
  return apiRequest('/events/upload-image', {
    method: 'POST',
    body: { dataUrl, existingUrl: existingUrl ?? null },
  });
}

export function deleteEvent(id: string, confirmCancelledCleanup = false): Promise<void> {
  const query = confirmCancelledCleanup ? '?confirmCancelledCleanup=true' : '';
  return apiRequest<void>(`/events/${id}${query}`, { method: 'DELETE' });
}

export function addEventSeats(id: string, seats: number): Promise<EventDTO> {
  return apiRequest<EventDTO>(`/events/${id}/add-seats`, {
    method: 'POST',
    body: { seats },
  });
}

export function bookEventTickets(
  id: string,
  payload: number | { tickets: number } | { selections: SeatSelectionInput[] },
): Promise<BookingDTO> {
  const body = typeof payload === 'number' ? { tickets: payload } : payload;
  return apiRequest<BookingDTO>(`/events/${id}/book`, {
    method: 'POST',
    body,
  });
}

export function getEventSeats(id: string): Promise<EventSeatsPayloadDTO> {
  return apiRequest<EventSeatsPayloadDTO>(`/events/${id}/seats`);
}

export function configureEventSeatLayout(
  id: string,
  categories: Array<{
    name: string;
    price: number;
    color: string;
    rows: string[];
    seatsPerRow: number;
  }>,
): Promise<EventSeatsPayloadDTO> {
  return apiRequest<EventSeatsPayloadDTO>(`/events/${id}/seat-layout`, {
    method: 'PUT',
    body: { categories },
  });
}

export function updateEventSeatsStatus(
  id: string,
  seatIds: string[],
  status: 'available' | 'blocked',
): Promise<EventSeatsPayloadDTO> {
  return apiRequest<EventSeatsPayloadDTO>(`/events/${id}/seats/status`, {
    method: 'PATCH',
    body: { seatIds, status },
  });
}

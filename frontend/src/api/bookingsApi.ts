import { apiRequest } from './client';
import type { BookingDTO } from './types';

export function listMyBookings(): Promise<BookingDTO[]> {
  return apiRequest<BookingDTO[]>('/bookings/me');
}

export function cancelBooking(id: string): Promise<BookingDTO> {
  return apiRequest<BookingDTO>(`/bookings/${id}/cancel`, { method: 'POST' });
}

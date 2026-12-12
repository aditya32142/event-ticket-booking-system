import { API_BASE_URL, ApiError, apiRequest, getAuthToken } from './client';
import type { ApiErrorEnvelope, BookingDTO, TicketValidationResultDTO } from './types';

export function listMyBookings(): Promise<BookingDTO[]> {
  return apiRequest<BookingDTO[]>('/bookings/me');
}

export function getPublicPass(
  ticketCode: string,
): Promise<BookingDTO & { attendeeName?: string }> {
  return apiRequest<BookingDTO & { attendeeName?: string }>(
    `/bookings/pass/${encodeURIComponent(ticketCode)}`,
  );
}

export function cancelBooking(id: string): Promise<BookingDTO> {
  return apiRequest<BookingDTO>(`/bookings/${id}/cancel`, { method: 'POST' });
}

export function validateBookingTicket(ticketCode: string): Promise<TicketValidationResultDTO> {
  return apiRequest<TicketValidationResultDTO>('/bookings/validate-ticket', {
    method: 'POST',
    body: { ticketCode },
  });
}

export async function downloadBookingTicketPdf(
  bookingId: string,
  ticketCode?: string,
): Promise<void> {
  const token = getAuthToken();
  const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}/ticket.pdf`, {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    const errJson = (await response.json().catch(() => null)) as ApiErrorEnvelope | null;
    throw new ApiError(
      response.status,
      errJson?.error?.code ?? 'REQUEST_FAILED',
      errJson?.error?.message ?? 'Unable to download PDF ticket',
    );
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `eventix-${ticketCode ?? bookingId}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

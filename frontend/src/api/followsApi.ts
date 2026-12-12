import { apiRequest } from './client';
import type { FollowStateDTO } from './types';

export function listMyFollows(): Promise<FollowStateDTO> {
  return apiRequest<FollowStateDTO>('/follows');
}

export function followEvent(eventId: string): Promise<FollowStateDTO> {
  return apiRequest<FollowStateDTO>(`/events/${eventId}/follow`, { method: 'POST' });
}

export function unfollowEvent(eventId: string): Promise<FollowStateDTO> {
  return apiRequest<FollowStateDTO>(`/events/${eventId}/follow`, { method: 'DELETE' });
}

export function followOrganizer(organizerName: string): Promise<FollowStateDTO> {
  return apiRequest<FollowStateDTO>('/follows/organizers', {
    method: 'POST',
    body: { organizerName },
  });
}

export function unfollowOrganizer(organizerName: string): Promise<FollowStateDTO> {
  return apiRequest<FollowStateDTO>('/follows/organizers', {
    method: 'DELETE',
    body: { organizerName },
  });
}

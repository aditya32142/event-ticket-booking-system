import { apiRequest } from './client';
import type { NotificationDTO, NotificationListDTO } from './types';

export function listMyNotifications(): Promise<NotificationListDTO> {
  return apiRequest<NotificationListDTO>('/notifications');
}

export function markNotificationRead(id: string): Promise<NotificationDTO> {
  return apiRequest<NotificationDTO>(`/notifications/${id}/read`, { method: 'POST' });
}

export function markAllNotificationsRead(): Promise<{ unreadCount: number }> {
  return apiRequest<{ unreadCount: number }>('/notifications/read-all', { method: 'POST' });
}

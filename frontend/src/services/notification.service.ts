import { NotificationDto, NotificationsResponseData } from '../types';
import { api } from './api';

export async function fetchNotifications(params?: {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}): Promise<NotificationsResponseData> {
  const response = await api.get<{
    success: boolean;
    data: NotificationsResponseData;
  }>('/notifications', {
    params: {
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
      ...(params?.unreadOnly ? { unreadOnly: 'true' } : {}),
    },
  });
  return response.data.data;
}

export async function markNotificationRead(
  notificationId: string
): Promise<{ notification: NotificationDto; unreadCount: number }> {
  const response = await api.patch<{
    success: boolean;
    data: { notification: NotificationDto; unreadCount: number };
  }>(`/notifications/${notificationId}/read`);
  return response.data.data;
}

export async function markAllNotificationsRead(): Promise<{
  updatedCount: number;
  unreadCount: number;
}> {
  const response = await api.patch<{
    success: boolean;
    data: { updatedCount: number; unreadCount: number };
  }>('/notifications/read-all');
  return response.data.data;
}

export async function deleteNotification(
  notificationId: string
): Promise<{ deletedId: string; unreadCount: number }> {
  const response = await api.delete<{
    success: boolean;
    data: { deletedId: string; unreadCount: number };
  }>(`/notifications/${notificationId}`);
  return response.data.data;
}

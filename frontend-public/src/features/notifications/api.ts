import { apiRequest } from '@/lib/api-client.ts'
import type {
  Notification,
  NotificationPage,
  NotificationReadAll,
  NotificationUnreadCount,
} from './types.ts'

export type ListNotificationsParams = {
  is_read?: boolean
  page?: number
  page_size?: number
}

export function getUnreadCount(): Promise<NotificationUnreadCount> {
  return apiRequest<NotificationUnreadCount>('/notifications/me/unread-count')
}

export function listNotifications(
  params: ListNotificationsParams = {},
): Promise<NotificationPage> {
  const qs = new URLSearchParams()
  if (params.is_read !== undefined) qs.set('is_read', String(params.is_read))
  if (params.page !== undefined) qs.set('page', String(params.page))
  if (params.page_size !== undefined) qs.set('page_size', String(params.page_size))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return apiRequest<NotificationPage>(`/notifications/me${suffix}`)
}

export function markAsRead(notificationId: string): Promise<Notification> {
  return apiRequest<Notification>(
    `/notifications/${encodeURIComponent(notificationId)}/read`,
    { method: 'PATCH' },
  )
}

export function markAllAsRead(): Promise<NotificationReadAll> {
  return apiRequest<NotificationReadAll>('/notifications/me/read-all', {
    method: 'PATCH',
  })
}
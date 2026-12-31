import { apiRequest } from "@/app/api-client";
import type {
  Notification,
  NotificationPage,
  NotificationReadAll,
  NotificationUnreadCount,
} from "@/features/notifications/types";

export const listMyNotifications = (filters: {
  page: number;
  page_size: number;
  is_read?: boolean;
}) =>
  apiRequest<NotificationPage>("/notifications/me", {
    query: filters,
  });

export const getMyUnreadNotificationCount = () =>
  apiRequest<NotificationUnreadCount>("/notifications/me/unread-count");

export const markNotificationAsRead = (id: string) =>
  apiRequest<Notification>(`/notifications/${id}/read`, {
    method: "PATCH",
  });

export const markAllMyNotificationsAsRead = () =>
  apiRequest<NotificationReadAll>("/notifications/me/read-all", {
    method: "PATCH",
  });

export const deleteMyNotification = (id: string) =>
  apiRequest<void>(`/notifications/${id}`, {
    method: "DELETE",
  });

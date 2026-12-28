import { useCallback, useEffect, useState } from "react";
import {
  deleteMyNotification,
  getMyUnreadNotificationCount,
  listMyNotifications,
  markAllMyNotificationsAsRead,
  markNotificationAsRead,
} from "@/features/notifications/api";
import type { NotificationPage } from "@/features/notifications/types";

export function useNotifications({
  pageSize = 20,
  isRead,
}: {
  pageSize?: number;
  isRead?: boolean;
} = {}) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<NotificationPage | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const reloadList = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await listMyNotifications({ page, page_size: pageSize, is_read: isRead }));
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Impossible de charger les notifications.",
      );
    } finally {
      setLoading(false);
    }
  }, [isRead, page, pageSize]);

  const reloadUnreadCount = useCallback(async () => {
    try {
      const result = await getMyUnreadNotificationCount();
      setUnreadCount(result.unread_count);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Impossible de charger le compteur de notifications.",
      );
    }
  }, []);

  const reload = useCallback(async () => {
    await Promise.all([reloadList(), reloadUnreadCount()]);
  }, [reloadList, reloadUnreadCount]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    setPage(1);
  }, [isRead]);

  const runAction = async (action: () => Promise<unknown>) => {
    setActionLoading(true);
    setError("");
    try {
      await action();
      await Promise.all([reloadList(), reloadUnreadCount()]);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Impossible de mettre à jour les notifications.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  return {
    notifications: data?.items ?? [],
    total: data?.total ?? 0,
    totalPages: data?.total_pages ?? 0,
    page,
    setPage,
    unreadCount,
    loading,
    actionLoading,
    error,
    reload,
    markRead: (id: string) =>
      runAction(() => markNotificationAsRead(id)),
    markAllRead: () => runAction(markAllMyNotificationsAsRead),
    remove: (id: string) => runAction(() => deleteMyNotification(id)),
  };
}

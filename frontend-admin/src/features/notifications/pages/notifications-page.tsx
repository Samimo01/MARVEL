import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { PageMeta } from "@/components/shared/page-meta";
import { Button } from "@/components/ui/button";
import { useLocale, useTranslations } from "@/i18n";
import { useNotifications } from "@/features/notifications/hooks/use-notifications";
import { useToast } from "@/components/shared/toast-provider";

export default function NotificationsPage() {
  const t = useTranslations("notificationsPage");
  const locale = useLocale();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const {
    notifications,
    total,
    totalPages,
    page,
    setPage,
    unreadCount,
    loading,
    actionLoading,
    error,
    reload,
    markRead,
    markAllRead,
    remove,
  } = useNotifications({
    pageSize: 20,
    isRead: filter === "all" ? undefined : filter === "read",
  });

  const runAction = (
    action: () => Promise<void>,
    successMessage: string,
  ) => {
    void action()
      .then(() => showToast({ type: "success", message: successMessage }))
      .catch((caught) =>
        showToast({
          type: "error",
          message:
            caught instanceof Error
              ? caught.message
              : t("feedback.actionError"),
        }),
      );
  };

  return (
    <div className="space-y-5">
      <PageMeta
        title={t("title")}
        description={t("description")}
      />
      <PageHeading title={t("title")} description={t("description")} />
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}{" "}
          <button
            type="button"
            className="font-medium underline"
            onClick={() => void reload()}
          >
            {t("retry")}
          </button>
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <label htmlFor="notification-filter" className="text-sm font-medium">
            {t("filter")}
          </label>
          <select
            id="notification-filter"
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value as "all" | "unread" | "read")
            }
            className="h-10 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="all">{t("all")}</option>
            <option value="unread">{t("unread")}</option>
            <option value="read">{t("read")}</option>
          </select>
          <span className="text-sm text-gray-500">
            {t("unreadCount", { count: unreadCount })}
          </span>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            disabled={actionLoading}
            onClick={() =>
              runAction(markAllRead, t("feedback.markAllReadSuccess"))
            }
          >
            {t("markAllRead")}
          </Button>
        )}
      </div>

      {loading ? (
        <p role="status" className="py-12 text-center text-sm text-gray-500">
          {t("loading")}
        </p>
      ) : notifications.length === 0 ? (
        <p className="rounded-xl border border-gray-200 py-12 text-center text-sm text-gray-500 dark:border-gray-800">
          {t("empty")}
        </p>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <article
              key={notification.id_notif}
              className={`rounded-xl border p-4 dark:border-gray-800 ${
                notification.is_read
                  ? "border-gray-200 bg-white dark:bg-gray-900"
                  : "border-brand-200 bg-brand-50/60 dark:border-brand-500/30 dark:bg-brand-500/10"
              }`}
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-gray-800 dark:text-white">
                      {notification.title ?? t("untitled")}
                    </h2>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-white/10 dark:text-gray-300">
                      {notification.is_read ? t("read") : t("unread")}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300">
                    {notification.message}
                  </p>
                  <time className="mt-2 block text-xs text-gray-400">
                    {new Date(
                      notification.sent_at ?? notification.created_at,
                    ).toLocaleString(locale)}
                  </time>
                </div>
                <div className="flex shrink-0 items-start gap-3">
                  {!notification.is_read && (
                    <button
                      type="button"
                      className="text-sm font-medium text-brand-600"
                      disabled={actionLoading}
                      onClick={() =>
                        runAction(
                          () => markRead(notification.id_notif),
                          t("feedback.markReadSuccess"),
                        )
                      }
                    >
                      {t("markRead")}
                    </button>
                  )}
                  <button
                    type="button"
                    className="text-sm text-red-600"
                    disabled={actionLoading}
                    onClick={() =>
                      runAction(
                        () => remove(notification.id_notif),
                        t("feedback.deleteSuccess"),
                      )
                    }
                  >
                    {t("delete")}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>{t("total", { count: total })}</span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || loading}
            onClick={() => setPage(page - 1)}
          >
            {t("previous")}
          </Button>
          <span className="flex items-center px-2">
            {page} / {Math.max(totalPages, 1)}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || loading}
            onClick={() => setPage(page + 1)}
          >
            {t("next")}
          </Button>
        </div>
      </div>
    </div>
  );
}

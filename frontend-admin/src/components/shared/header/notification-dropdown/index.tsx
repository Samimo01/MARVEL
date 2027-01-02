import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useLocale, useTranslations } from "@/i18n";
import { BellIcon, XIcon } from "@/icons";
import { cn } from "@/utils";
import { useState } from "react";
import { Link } from "react-router";
import { useNotifications } from "@/features/notifications/hooks/use-notifications";

export default function NotificationDropdown() {
  const t = useTranslations("header.notifications");
  const locale = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const {
    notifications,
    unreadCount,
    loading,
    actionLoading,
    error,
    reload,
    markRead,
    markAllRead,
    remove,
  } = useNotifications({ pageSize: 8 });

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open) void reload();
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon-lg"
            className="relative"
            aria-label={`${t("title")}${unreadCount ? ` (${unreadCount})` : ""}`}
          >
            <BellIcon className="size-auto!" />
            {unreadCount > 0 && (
              <span
                className="absolute -top-2 -end-2 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white"
                aria-hidden="true"
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Button>
        }
      />

      <DropdownMenuContent
        align="end"
        sideOffset={12}
        className="w-87.5 overflow-hidden p-3 sm:w-90.25 dark:bg-[#1E2635]"
      >
        <div className="flex items-center justify-between pb-3">
          <div>
            <h5 className="text-title-sm font-semibold text-gray-800 dark:text-gray-200">
              {t("title")}
            </h5>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {t("unreadCount", { count: unreadCount })}
            </p>
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <Button
                variant="link"
                size="sm"
                disabled={actionLoading}
                onClick={() => void markAllRead()}
              >
                {t("markAllRead")}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => setIsOpen(false)}
              aria-label={t("close")}
            >
              <XIcon className="size-5" />
            </Button>
          </div>
        </div>

        <DropdownMenuSeparator className="my-0" />

        <ScrollArea scrollbars="vertical" className="h-96">
          <div className="flex flex-col gap-2 py-2 pe-2">
            {loading && (
              <p role="status" className="py-8 text-center text-sm text-gray-500">
                {t("loading")}
              </p>
            )}
            {error && (
              <div role="alert" className="text-sm text-red-600">
                {error}{" "}
                <button
                  type="button"
                  className="font-medium underline"
                  onClick={() => void reload()}
                >
                  {t("retry")}
                </button>
              </div>
            )}
            {!loading && notifications.length === 0 && !error && (
              <p className="py-8 text-center text-sm text-gray-500">
                {t("empty")}
              </p>
            )}
            {notifications.map((item) => (
              <div
                key={item.id_notif}
                className={cn(
                  "rounded-lg border border-gray-100 p-3 dark:border-gray-800",
                  !item.is_read && "bg-brand-50/70 dark:bg-brand-500/10",
                )}
              >
                <p className="font-medium text-gray-800 dark:text-white/90">
                  {item.title ?? t("untitled")}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300">
                  {item.message}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <time className="text-xs text-gray-400">
                    {new Date(
                      item.sent_at ?? item.created_at,
                    ).toLocaleString(locale)}
                  </time>
                  <div className="flex gap-2">
                    {!item.is_read && (
                      <button
                        type="button"
                        className="text-xs font-medium text-brand-600"
                        disabled={actionLoading}
                        onClick={() => void markRead(item.id_notif)}
                      >
                        {t("markRead")}
                      </button>
                    )}
                    <button
                      type="button"
                      className="text-xs text-red-600"
                      disabled={actionLoading}
                      onClick={() => void remove(item.id_notif)}
                    >
                      {t("delete")}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        <Button
          variant="outline"
          size="default"
          nativeButton={false}
          render={<Link to="/notifications" />}
          className="mt-3 w-full"
          onClick={() => setIsOpen(false)}
        >
          {t("viewAll")}
        </Button>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

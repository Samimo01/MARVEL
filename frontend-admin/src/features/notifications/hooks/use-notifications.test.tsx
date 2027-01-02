import { act, renderHook, waitFor } from "@testing-library/react";
import { useNotifications } from "@/features/notifications/hooks/use-notifications";

const mocks = vi.hoisted(() => ({
  listMyNotifications: vi.fn(),
  getMyUnreadNotificationCount: vi.fn(),
  markNotificationAsRead: vi.fn(),
  markAllMyNotificationsAsRead: vi.fn(),
  deleteMyNotification: vi.fn(),
}));

vi.mock("@/features/notifications/api", () => ({
  listMyNotifications: mocks.listMyNotifications,
  getMyUnreadNotificationCount: mocks.getMyUnreadNotificationCount,
  markNotificationAsRead: mocks.markNotificationAsRead,
  markAllMyNotificationsAsRead: mocks.markAllMyNotificationsAsRead,
  deleteMyNotification: mocks.deleteMyNotification,
}));

const notification = {
  id_notif: "notif-1",
  title: "Nouvelle mission",
  message: "Une mission vous attend.",
  sent_at: null,
  entity_type: "mission",
  entity_id: "mission-1",
  is_read: false,
  created_at: "2026-01-01T10:00:00Z",
  updated_at: "2026-01-01T10:00:00Z",
};

describe("useNotifications", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listMyNotifications.mockResolvedValue({
      items: [notification],
      total: 1,
      page: 1,
      page_size: 20,
      total_pages: 1,
    });
    mocks.getMyUnreadNotificationCount.mockResolvedValue({ unread_count: 1 });
  });

  it("loads notifications and unread count with the configured page size", async () => {
    const { result } = renderHook(() =>
      useNotifications({ pageSize: 10, isRead: false }),
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.notifications).toEqual([notification]);
    expect(result.current.unreadCount).toBe(1);
    expect(mocks.listMyNotifications).toHaveBeenCalledWith({
      page: 1,
      page_size: 10,
      is_read: false,
    });
  });

  it("refreshes the list and unread count after marking all as read", async () => {
    mocks.markAllMyNotificationsAsRead.mockResolvedValue({ updated_count: 1 });
    const { result } = renderHook(() => useNotifications());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.markAllRead();
    });

    expect(mocks.markAllMyNotificationsAsRead).toHaveBeenCalledTimes(1);
    expect(mocks.listMyNotifications).toHaveBeenCalledTimes(2);
    expect(mocks.getMyUnreadNotificationCount).toHaveBeenCalledTimes(2);
    expect(result.current.actionLoading).toBe(false);
  });

  it("rejects action failures so the page can show them as toasts", async () => {
    mocks.deleteMyNotification.mockRejectedValue(
      new Error("Suppression impossible."),
    );
    const { result } = renderHook(() => useNotifications());

    await act(async () => {
      await expect(result.current.remove("notif-1")).rejects.toThrow(
        "Suppression impossible.",
      );
    });

    expect(result.current.actionLoading).toBe(false);
  });

  it("keeps unread-count errors visible", async () => {
    mocks.getMyUnreadNotificationCount.mockRejectedValue(
      new Error("Compteur indisponible."),
    );
    const { result } = renderHook(() => useNotifications());

    await waitFor(() =>
      expect(result.current.error).toBe("Compteur indisponible."),
    );
  });
});

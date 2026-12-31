import {
  deleteMyNotification,
  getMyUnreadNotificationCount,
  listMyNotifications,
  markAllMyNotificationsAsRead,
  markNotificationAsRead,
} from "@/features/notifications/api";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubJson(value: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      json: async () => value,
      text: async () => JSON.stringify(value),
    }),
  );
  return vi.mocked(fetch);
}

describe("notifications api", () => {
  it("lists notifications with page, size and read filters", async () => {
    stubJson({ items: [], total: 0, page: 1, page_size: 20, total_pages: 0 });
    const fetchMock = vi.mocked(fetch);

    await listMyNotifications({ page: 2, page_size: 10, is_read: false });

    const [url] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/notifications/me");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("page_size")).toBe("10");
    expect(url.searchParams.get("is_read")).toBe("false");
  });

  it("gets the unread notification count", async () => {
    stubJson({ unread_count: 5 });
    await expect(getMyUnreadNotificationCount()).resolves.toEqual({
      unread_count: 5,
    });
    expect((vi.mocked(fetch).mock.calls[0][0] as URL).pathname).toBe(
      "/api/v1/notifications/me/unread-count",
    );
  });

  it("marks one notification and all notifications as read", async () => {
    const notification = { id_notif: "notif-1", message: "Message", is_read: true };
    const fetchMock = stubJson(notification);

    await markNotificationAsRead("notif-1");
    await markAllMyNotificationsAsRead();

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe(
      "/api/v1/notifications/notif-1/read",
    );
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PATCH" });
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe(
      "/api/v1/notifications/me/read-all",
    );
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "PATCH" });
  });

  it("deletes a notification", async () => {
    const fetchMock = stubJson(undefined);

    await deleteMyNotification("notif-1");

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe(
      "/api/v1/notifications/notif-1",
    );
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "DELETE" });
  });
});

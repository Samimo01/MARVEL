import {
  getAvailableDashboards,
  getCollectionDashboard,
  getDashboard,
  getStockDashboard,
  getTreasurerDashboard,
} from "@/features/dashboard/api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("dashboard api", () => {
  it("requests the administrator dashboard", async () => {
    const dashboard = {
      generated_at: "2026-12-30T00:00:00Z",
      financial_donations: {
        total_amount: "125000",
        count: 4,
        daily: [],
        monthly: [],
        yearly: [],
      },
      natural_donations: { declared_count: 7, by_category: [] },
      campaigns: { active_count: 2 },
      pending_actions: {
        total: 3,
        help_requests: 1,
        volunteer_requests: 1,
        natural_donations_to_validate: 1,
        sign_ins_to_validate: 0,
      },
      recent_activity: [],
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      json: async () => dashboard,
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(getDashboard()).resolves.toEqual(dashboard);

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/admin/dashboard");
    expect(init.credentials).toBe("include");
  });

  it("requests available dashboards", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      json: async () => ({
        available: ["admin", "stock_manager"],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAvailableDashboards()).resolves.toEqual({
      available: ["admin", "stock_manager"],
    });
    const [url] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/dashboard/me");
  });

  it.each([
    [getStockDashboard, "/api/v1/dashboard/stock-manager"],
    [getCollectionDashboard, "/api/v1/dashboard/collection-manager"],
    [getTreasurerDashboard, "/api/v1/dashboard/treasurer"],
  ])("requests a role dashboard", async (request, pathname) => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      json: async () => ({ generated_at: "2026-12-30T00:00:00Z" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await request();
    const [url] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe(pathname);
  });
});

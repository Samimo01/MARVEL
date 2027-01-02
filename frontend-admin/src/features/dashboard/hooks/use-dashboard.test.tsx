import { act, renderHook, waitFor } from "@testing-library/react";
import { ApiError } from "@/app/api-client";
import { useDashboard } from "@/features/dashboard/hooks/use-dashboard";

const mocks = vi.hoisted(() => ({
  getDashboard: vi.fn(),
  getAvailableDashboards: vi.fn(),
  getStockDashboard: vi.fn(),
  getCollectionDashboard: vi.fn(),
  getTreasurerDashboard: vi.fn(),
}));

vi.mock("@/features/dashboard/api", () => ({
  getDashboard: mocks.getDashboard,
  getAvailableDashboards: mocks.getAvailableDashboards,
  getStockDashboard: mocks.getStockDashboard,
  getCollectionDashboard: mocks.getCollectionDashboard,
  getTreasurerDashboard: mocks.getTreasurerDashboard,
}));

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

describe("useDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAvailableDashboards.mockResolvedValue({
      available: ["admin"],
    });
  });

  it("loads dashboard data", async () => {
    mocks.getDashboard.mockResolvedValue(dashboard);
    const { result } = renderHook(() => useDashboard());

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.data).toEqual(dashboard);
    expect(result.current.error).toBeNull();
  });

  it("loads a stock dashboard selected through /dashboard/me", async () => {
    const stockDashboard = {
      generated_at: "2026-12-30T00:00:00Z",
      notifications: { unread_count: 0, latest: [] },
      stock: {
        total_items: 12,
        out_of_stock_count: 2,
        below_limit_count: 3,
        critical: [],
      },
      natural_donations: {
        by_status: {
          Declare: 1,
          valid: 2,
          Collection_Planned: 3,
          Refuse: 1,
          In_Stock: 4,
        },
        to_validate: 1,
        to_plan_collect: 3,
        to_receive: 2,
      },
      items: {
        received_not_stocked: 2,
        non_compliant_count: 1,
        stocked_quantity: "25",
      },
      collects: { upcoming: [], late_count: 0 },
      distributions: {
        by_status: {
          Planned: 1,
          Exited: 2,
          Delivered_confirmed: 3,
          Canceled: 1,
        },
        next_7_days: [],
        exited_not_confirmed_count: 1,
        distributed_quantity: "10",
      },
    };
    mocks.getAvailableDashboards.mockResolvedValue({
      available: ["stock_manager"],
    });
    mocks.getStockDashboard.mockResolvedValue(stockDashboard);

    const { result } = renderHook(() => useDashboard());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.selected).toBe("stock_manager");
    expect(result.current.data).toEqual(stockDashboard);
    expect(mocks.getStockDashboard).toHaveBeenCalledTimes(1);
  });

  it("maps 403 errors to an administrator-specific message", async () => {
    mocks.getDashboard.mockRejectedValue(
      new ApiError(403, "Accès refusé."),
    );
    const { result } = renderHook(() => useDashboard());

    await waitFor(() =>
      expect(result.current.error).toEqual({ kind: "forbidden" }),
    );
    expect(result.current.loading).toBe(false);
  });

  it("reloads dashboard data", async () => {
    mocks.getDashboard.mockResolvedValue(dashboard);
    const { result } = renderHook(() => useDashboard());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.reload();
    });

    expect(mocks.getDashboard).toHaveBeenCalledTimes(2);
    expect(result.current.data).toEqual(dashboard);
  });

  it("shows a fallback error for a network failure", async () => {
    mocks.getDashboard.mockRejectedValue(new Error("Offline"));
    const { result } = renderHook(() => useDashboard());

    await waitFor(() =>
      expect(result.current.error).toEqual({ kind: "unexpected" }),
    );
  });
});

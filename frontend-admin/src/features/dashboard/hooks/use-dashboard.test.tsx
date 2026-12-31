import { act, renderHook, waitFor } from "@testing-library/react";
import { ApiError } from "@/app/api-client";
import { useDashboard } from "@/features/dashboard/hooks/use-dashboard";

const mocks = vi.hoisted(() => ({
  getDashboard: vi.fn(),
}));

vi.mock("@/features/dashboard/api", () => ({
  getDashboard: mocks.getDashboard,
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
  });

  it("loads dashboard data", async () => {
    mocks.getDashboard.mockResolvedValue(dashboard);
    const { result } = renderHook(() => useDashboard());

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.data).toEqual(dashboard);
    expect(result.current.error).toBe("");
  });

  it("maps 403 errors to an administrator-specific message", async () => {
    mocks.getDashboard.mockRejectedValue(
      new ApiError(403, "Accès refusé."),
    );
    const { result } = renderHook(() => useDashboard());

    await waitFor(() =>
      expect(result.current.error).toBe(
        "Ce tableau de bord est réservé aux administrateurs.",
      ),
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
      expect(result.current.error).toBe(
        "Impossible de charger le tableau de bord.",
      ),
    );
  });
});

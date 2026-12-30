import { act, renderHook, waitFor } from "@testing-library/react";
import { ROLE } from "@/app/auth/permissions";
import { useDistributions } from "@/features/distributions/hooks/use-distributions";

const mocks = vi.hoisted(() => ({
  useSession: vi.fn(),
  listDistributions: vi.fn(),
  listStockItems: vi.fn(),
  listBeneficiaries: vi.fn(),
  getBeneficiary: vi.fn(),
  getDistribution: vi.fn(),
  stockOutDistribution: vi.fn(),
}));

vi.mock("@/app/auth/session-context", () => ({
  useSession: mocks.useSession,
}));
vi.mock("@/features/distributions/api", () => ({
  listDistributions: mocks.listDistributions,
  getDistribution: mocks.getDistribution,
  stockOutDistribution: mocks.stockOutDistribution,
  cancelDistribution: vi.fn(),
  confirmDistribution: vi.fn(),
  createDistribution: vi.fn(),
  updateDistribution: vi.fn(),
}));
vi.mock("@/features/stock/api", () => ({
  listStockItems: mocks.listStockItems,
}));
vi.mock("@/features/beneficiaries/api", () => ({
  listBeneficiaries: mocks.listBeneficiaries,
  getBeneficiary: mocks.getBeneficiary,
}));

describe("useDistributions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useSession.mockReturnValue({ roles: [ROLE.collection] });
    mocks.listStockItems.mockResolvedValue([
      { id_stock: "stock-1", title: "Riz", available_quantity: "12", limit_alert: null },
    ]);
    mocks.listBeneficiaries.mockResolvedValue({
      items: [{
        id_ben_file: "ben-1",
        status: "activated",
        beneficiary: { firstname: "Ada", lastname: "Admin" },
      }],
      total: 1,
      page: 1,
      page_size: 100,
    });
  });

  it("loads distributions and canManage roles", async () => {
    mocks.listDistributions.mockResolvedValue([
      { id_distribution: "dist-1", id_ben_file: "ben-1", status: "Planned", distribution_date: null, created_at: "2026-01-01" },
    ]);
    const { result } = renderHook(() => useDistributions());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toHaveLength(1);
    expect(result.current.canManage).toBe(true);
  });

  it("limits stock actions to stock manager and administrator", () => {
    mocks.listDistributions.mockResolvedValue([]);
    mocks.useSession.mockReturnValue({ roles: [ROLE.collection] });
    const collection = renderHook(() => useDistributions());
    expect(collection.result.current.canPerformStockActions).toBe(false);

    mocks.useSession.mockReturnValue({ roles: [ROLE.stock] });
    const stock = renderHook(() => useDistributions());
    expect(stock.result.current.canPerformStockActions).toBe(true);
  });

  it("loads a distribution detail", async () => {
    mocks.listDistributions.mockResolvedValue([]);
    mocks.getDistribution.mockResolvedValue({
      id_distribution: "dist-1",
      id_ben_file: "ben-1",
      status: "Planned",
      distribution_date: null,
      created_at: "2026-01-01",
      created_by: null,
      lines: [],
    });
    const { result } = renderHook(() => useDistributions());

    await act(async () => {
      await expect(result.current.openDetail("dist-1")).resolves.toMatchObject({
        id_distribution: "dist-1",
      });
    });
  });
});

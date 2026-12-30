import { act, renderHook, waitFor } from "@testing-library/react";
import { ROLE } from "@/app/auth/permissions";
import { useStock } from "@/features/stock/hooks/use-stock";

const mocks = vi.hoisted(() => ({
  useSession: vi.fn(),
  listStockItems: vi.fn(),
  listObjectTypes: vi.fn(),
  adjustStockQuantity: vi.fn(),
}));

vi.mock("@/app/auth/session-context", () => ({
  useSession: mocks.useSession,
}));
vi.mock("@/features/stock/api", () => ({
  listStockItems: mocks.listStockItems,
  listObjectTypes: mocks.listObjectTypes,
  adjustStockQuantity: mocks.adjustStockQuantity,
  createStock: vi.fn(),
  updateStock: vi.fn(),
  deleteStock: vi.fn(),
  getStock: vi.fn(),
  listStockNaturalItems: vi.fn(),
}));

describe("useStock", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useSession.mockReturnValue({ roles: [ROLE.stock] });
    mocks.listObjectTypes.mockResolvedValue([]);
  });

  it("loads stock and derives categories", async () => {
    mocks.listStockItems.mockResolvedValue([
      { id_stock: "stock-1", title: "Riz", available_quantity: "12", limit_alert: "5", category: "Alimentaire" },
      { id_stock: "stock-2", title: "Couvertures", available_quantity: "3", limit_alert: "5", category: "Urgence" },
    ]);
    const { result } = renderHook(() => useStock());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.categories).toEqual(["Alimentaire", "Urgence"]);
  });

  it("filters available and low stock", async () => {
    mocks.listStockItems.mockResolvedValue([
      { id_stock: "stock-1", title: "Riz", available_quantity: "12", limit_alert: "5", category: "Alimentaire" },
      { id_stock: "stock-2", title: "Couvertures", available_quantity: "3", limit_alert: "5", category: "Urgence" },
    ]);
    const { result } = renderHook(() => useStock());
    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => result.current.setStatus("low"));
    expect(result.current.data.map((item) => item.id_stock)).toEqual(["stock-2"]);

    act(() => result.current.setStatus("available"));
    expect(result.current.data.map((item) => item.id_stock)).toEqual(["stock-1"]);
  });

  it("only administrators can delete stock", () => {
    mocks.listStockItems.mockResolvedValue([]);
    mocks.useSession.mockReturnValue({ roles: [ROLE.stock] });
    const stockManager = renderHook(() => useStock());
    expect(stockManager.result.current.canDelete).toBe(false);

    mocks.useSession.mockReturnValue({ roles: [ROLE.administrator] });
    const administrator = renderHook(() => useStock());
    expect(administrator.result.current.canDelete).toBe(true);
  });
});

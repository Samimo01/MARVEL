import { act, renderHook, waitFor } from "@testing-library/react";
import { useReceipts } from "@/features/receipts/hooks/use-receipts";

const apiMocks = vi.hoisted(() => ({
  listReceipts: vi.fn(),
  openReceipt: vi.fn(),
}));

vi.mock("@/features/receipts/api", () => apiMocks);

const receipts = [
  {
    id_don_f: "receipt-1",
    amount: "2500",
    status: "Success",
    created_at: "2026-01-01T10:00:00Z",
    paid_at: "2026-01-02T10:00:00Z",
    is_anonymous: true,
    id_campaign: "campaign-1",
  },
  {
    id_don_f: "receipt-2",
    amount: 500,
    status: "Pending",
    created_at: "2026-01-03T10:00:00Z",
    is_anonymous: false,
    id_campaign: "campaign-1",
  },
];

describe("useReceipts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.listReceipts.mockResolvedValue(receipts);
  });

  it("loads receipts and enables PDF access only for successful donations", async () => {
    const { result } = renderHook(() => useReceipts());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(apiMocks.listReceipts).toHaveBeenCalledTimes(1);
    expect(result.current.rows).toEqual([
      { ...receipts[0], canDownload: true },
      { ...receipts[1], canDownload: false },
    ]);
  });

  it("exposes load errors and reloads the receipt list", async () => {
    apiMocks.listReceipts
      .mockRejectedValueOnce(new Error("Reçus indisponibles."))
      .mockResolvedValueOnce([receipts[0]]);
    const { result } = renderHook(() => useReceipts());

    await waitFor(() =>
      expect(result.current.error).toBe("Reçus indisponibles."),
    );
    await act(async () => {
      await result.current.reload();
    });

    expect(result.current.error).toBe("");
    expect(result.current.rows).toEqual([{ ...receipts[0], canDownload: true }]);
  });
});

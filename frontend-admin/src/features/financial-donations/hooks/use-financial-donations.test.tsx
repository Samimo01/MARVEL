import { act, renderHook, waitFor } from "@testing-library/react";
import { useFinancialDonations } from "@/features/financial-donations/hooks/use-financial-donations";

const apiMocks = vi.hoisted(() => ({
  listFinancialDonations: vi.fn(),
  getFinancialDonation: vi.fn(),
  getFinancialDonationPaymentStatus: vi.fn(),
  openFinancialDonationReceipt: vi.fn(),
}));
const campaignApiMocks = vi.hoisted(() => ({
  listCampaigns: vi.fn(),
}));

vi.mock("@/features/financial-donations/api", () => apiMocks);
vi.mock("@/features/campaigns/api", () => campaignApiMocks);

const donations = [
  {
    id_don_f: "donation-success",
    amount: "1500",
    status: "Success",
    created_at: "2026-01-01T10:00:00Z",
    is_anonymous: true,
    id_campaign: "campaign-1",
  },
  {
    id_don_f: "donation-pending",
    amount: 500,
    status: "Pending",
    created_at: "2026-01-02T10:00:00Z",
    is_anonymous: false,
    id_campaign: "campaign-1",
  },
];

describe("useFinancialDonations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.listFinancialDonations.mockResolvedValue(donations);
    campaignApiMocks.listCampaigns.mockResolvedValue([
      { id_campaign: "campaign-1", title: "Campagne Hiver", status: "Published" },
    ]);
  });

  it("loads donations and enables receipts only for successful payments", async () => {
    const { result } = renderHook(() => useFinancialDonations());

    await waitFor(() => expect(result.current.loading).toBe(false));
    await waitFor(() => expect(result.current.campaignsLoading).toBe(false));

    expect(apiMocks.listFinancialDonations).toHaveBeenCalledWith({
      limit: 50,
      offset: 0,
    });
    expect(result.current.rows).toEqual([
      { ...donations[0], canDownloadReceipt: true },
      { ...donations[1], canDownloadReceipt: false },
    ]);
    expect(result.current.campaigns).toEqual([
      { id_campaign: "campaign-1", title: "Campagne Hiver", status: "Published" },
    ]);
  });

  it("reloads donations when filters change", async () => {
    const { result } = renderHook(() => useFinancialDonations());
    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => {
      result.current.setFilters({
        limit: 50,
        offset: 0,
        status: "Pending",
      });
    });

    await waitFor(() =>
      expect(apiMocks.listFinancialDonations).toHaveBeenLastCalledWith({
        limit: 50,
        offset: 0,
        status: "Pending",
      }),
    );
  });

  it("exposes load errors and can retry", async () => {
    apiMocks.listFinancialDonations
      .mockRejectedValueOnce(new Error("Service indisponible."))
      .mockResolvedValueOnce(donations);
    const { result } = renderHook(() => useFinancialDonations());

    await waitFor(() =>
      expect(result.current.error).toBe("Service indisponible."),
    );
    await act(async () => {
      await result.current.reload();
    });

    expect(result.current.error).toBe("");
    expect(result.current.rows).toHaveLength(2);
  });

  it("keeps donations available when campaigns fail to load", async () => {
    campaignApiMocks.listCampaigns.mockRejectedValueOnce(
      new Error("Campagnes indisponibles."),
    );
    const { result } = renderHook(() => useFinancialDonations());

    await waitFor(() => expect(result.current.loading).toBe(false));
    await waitFor(() =>
      expect(result.current.campaignsError).toBe("Campagnes indisponibles."),
    );

    expect(result.current.rows).toHaveLength(2);
    expect(result.current.campaigns).toEqual([]);
  });
});

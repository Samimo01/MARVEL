import { listReceipts, openReceipt } from "@/features/receipts/api";

const apiMocks = vi.hoisted(() => ({
  getSuccessfulDonations: vi.fn(),
  openFinancialDonationReceipt: vi.fn(),
}));

vi.mock("@/features/financial-donations/api", () => apiMocks);

describe("receipts api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses the successful financial donations service for the receipt list", async () => {
    const receipts = [{ id_don_f: "donation-1", status: "Success" }];
    apiMocks.getSuccessfulDonations.mockResolvedValue(receipts);

    await expect(listReceipts()).resolves.toEqual(receipts);
    expect(apiMocks.getSuccessfulDonations).toHaveBeenCalledTimes(1);
  });

  it("delegates receipt opening to the financial donations service", async () => {
    apiMocks.openFinancialDonationReceipt.mockResolvedValue(undefined);

    await openReceipt("donation-1");

    expect(apiMocks.openFinancialDonationReceipt).toHaveBeenCalledWith(
      "donation-1",
    );
  });
});

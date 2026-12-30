import {
  getFinancialDonation,
  getFinancialDonationPaymentStatus,
  getSuccessfulDonations,
  listFinancialDonations,
  openFinancialDonationReceipt,
} from "@/features/financial-donations/api";

const apiMocks = vi.hoisted(() => ({
  apiRequest: vi.fn(),
  apiOpenDocument: vi.fn(),
}));

vi.mock("@/app/api-client", () => apiMocks);

describe("financial donations api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.apiRequest.mockResolvedValue([]);
    apiMocks.apiOpenDocument.mockResolvedValue(undefined);
  });

  it("lists donations with the supplied filters", async () => {
    const filters = {
      status: "Success",
      id_campaign: "campaign-1",
      start_date: "2026-01-01T00:00:00.000Z",
      limit: 50,
      offset: 0,
    };

    await listFinancialDonations(filters);

    expect(apiMocks.apiRequest).toHaveBeenCalledWith("/dons", {
      query: filters,
    });
  });

  it("loads donation details and payment status", async () => {
    await getFinancialDonation("donation-1");
    await getFinancialDonationPaymentStatus("donation-1");
    await getSuccessfulDonations();

    expect(apiMocks.apiRequest).toHaveBeenNthCalledWith(1, "/dons/donation-1");
    expect(apiMocks.apiRequest).toHaveBeenNthCalledWith(
      2,
      "/dons/financiers/donation-1/payment-status",
    );
    expect(apiMocks.apiRequest).toHaveBeenNthCalledWith(3, "/dons/succeed");
  });

  it("opens the donation receipt document", async () => {
    await openFinancialDonationReceipt("donation-1");

    expect(apiMocks.apiOpenDocument).toHaveBeenCalledWith(
      "/dons/donation-1/receipt",
    );
  });
});

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { HelmetProvider } from "react-helmet-async";
import { ApiError } from "@/app/api-client";
import FinancialDonationsPage from "@/features/financial-donations/pages/financial-donations-page";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  useFinancialDonations: vi.fn(),
  setFilters: vi.fn(),
  reload: vi.fn(),
  reloadCampaigns: vi.fn(),
  openReceipt: vi.fn(),
  getDetail: vi.fn(),
  getPaymentStatus: vi.fn(),
}));

vi.mock("@/features/financial-donations/hooks/use-financial-donations", () => ({
  useFinancialDonations: mocks.useFinancialDonations,
}));

const donation = {
  id_don_f: "donation-1",
  amount: "1500",
  status: "Success",
  created_at: "2026-01-01T10:00:00Z",
  is_anonymous: true,
  id_campaign: "campaign-1",
  canDownloadReceipt: true,
};

describe("FinancialDonationsPage", () => {
  function renderPage() {
    return render(
      <HelmetProvider>
        <MemoryRouter>
          <FinancialDonationsPage />
        </MemoryRouter>
      </HelmetProvider>,
    );
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    mocks.useFinancialDonations.mockReturnValue({
      rows: [donation],
      campaigns: [{
        id_campaign: "campaign-1",
        title: "Campagne Hiver",
        status: "Published",
      }],
      campaignsLoading: false,
      campaignsError: "",
      reloadCampaigns: mocks.reloadCampaigns,
      loading: false,
      error: "",
      openReceipt: mocks.openReceipt,
      reload: mocks.reload,
      setFilters: mocks.setFilters,
      getDetail: mocks.getDetail,
      getPaymentStatus: mocks.getPaymentStatus,
    });
    mocks.openReceipt.mockResolvedValue(undefined);
    mocks.getDetail.mockResolvedValue({
      ...donation,
      canDownloadReceipt: undefined,
    });
    mocks.getPaymentStatus.mockResolvedValue({
      status: "Paid",
      reference_payment: "PAY-123",
      paid_at: "2026-01-02T10:00:00Z",
    });
  });

  it.each([
    ["fr", "Dons financiers", "Filtrer"],
    ["en", "Financial donations", "Filter"],
    ["ar", "التبرعات المالية", "تصفية"],
  ])("translates the page and filters in %s", async (locale, title, filterLabel) => {
    await i18n.changeLanguage(locale);

    renderPage();

    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: filterLabel })).toBeInTheDocument();
  });

  it("applies and resets donation filters", () => {
    renderPage();

    fireEvent.change(screen.getByLabelText("Statut"), {
      target: { value: "Pending" },
    });
    fireEvent.change(screen.getByLabelText("Campagne"), {
      target: { value: "campaign-1" },
    });
    expect(
      screen.getByRole("option", { name: "Campagne Hiver" }),
    ).toHaveValue("campaign-1");
    fireEvent.change(screen.getByLabelText("Depuis"), {
      target: { value: "2026-01-01T10:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Filtrer" }));

    expect(mocks.setFilters).toHaveBeenLastCalledWith(
      expect.objectContaining({
        limit: 50,
        offset: 0,
        status: "Pending",
        id_campaign: "campaign-1",
        start_date: expect.any(String),
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Réinitialiser" }));
    expect(mocks.setFilters).toHaveBeenLastCalledWith({ limit: 50, offset: 0 });
  });

  it("opens donation details and a receipt", async () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Détail" }));
    expect(await screen.findByText("PAY-123")).toBeInTheDocument();
    expect(mocks.getDetail).toHaveBeenCalledWith("donation-1");
    expect(mocks.getPaymentStatus).toHaveBeenCalledWith("donation-1");

    fireEvent.click(screen.getByRole("button", { name: "Fermer" }));
    fireEvent.click(screen.getByRole("button", { name: "Afficher le reçu" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Reçu PDF ouvert dans un nouvel onglet.",
    );
    expect(mocks.openReceipt).toHaveBeenCalledWith("donation-1");
  });

  it.each([
    ["fr", "Vous n’êtes pas autorisé à consulter les détails de ce don."],
    ["en", "You are not authorized to view this donation's details."],
    ["ar", "غير مصرح لك بالاطلاع على تفاصيل هذا التبرع."],
  ])("localizes the donation detail access error in %s", async (locale, message) => {
    await i18n.changeLanguage(locale);
    mocks.getDetail.mockRejectedValueOnce(
      new ApiError(403, "Vous n'êtes pas autorisé à accéder à ce don."),
    );

    renderPage();
    fireEvent.click(
      screen.getByRole("button", {
        name: locale === "fr" ? "Détail" : locale === "en" ? "Details" : "التفاصيل",
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
  });

  it("reports receipt and list errors with retry actions", async () => {
    mocks.useFinancialDonations.mockReturnValue({
      ...mocks.useFinancialDonations(),
      error: "Liste indisponible.",
    });
    mocks.openReceipt.mockRejectedValue(new Error("Reçu indisponible."));
    renderPage();

    expect(screen.getByRole("alert")).toHaveTextContent("Liste indisponible.");
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    fireEvent.click(screen.getByRole("button", { name: "Afficher le reçu" }));

    await waitFor(() =>
      expect(screen.getAllByRole("alert").some((alert) =>
        alert.textContent?.includes("Reçu indisponible."),
      )).toBe(true),
    );
    expect(mocks.reload).toHaveBeenCalledTimes(1);
  });
});

import { fireEvent, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router";
import CampaignsPage from "@/features/campaigns/pages/campaigns-page";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  useCampaigns: vi.fn(),
  reload: vi.fn(),
}));

vi.mock("@/features/campaigns/hooks/use-campaigns", () => ({
  useCampaigns: mocks.useCampaigns,
}));

describe("CampaignsPage", () => {
  function renderPage() {
    return render(
      <HelmetProvider>
        <MemoryRouter>
          <CampaignsPage />
        </MemoryRouter>
      </HelmetProvider>,
    );
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    mocks.useCampaigns.mockReturnValue({
      rows: [],
      loading: false,
      error: "",
      publish: vi.fn(),
      close: vi.fn(),
      reload: mocks.reload,
      create: vi.fn(),
      update: vi.fn(),
      deactivate: vi.fn(),
      remove: vi.fn(),
      getDetail: vi.fn(),
      getGauge: vi.fn(),
      getDonations: vi.fn(),
    });
  });

  it.each([
    ["en", "Campaigns"],
    ["fr", "Campagnes"],
    ["ar", "الحملات"],
  ])("translates the campaign page in %s", async (locale, expected) => {
    await i18n.changeLanguage(locale);

    renderPage();

    expect(screen.getByRole("heading", { name: expected })).toBeInTheDocument();
  });

  it("opens the campaign form with translated labels", () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Nouvelle campagne" }));

    expect(screen.getByText("Renseignez les informations publiques de la campagne.")).toBeInTheDocument();
    expect(screen.getByText("Catégories")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Urgence, Santé")).toBeInTheDocument();
  });
});

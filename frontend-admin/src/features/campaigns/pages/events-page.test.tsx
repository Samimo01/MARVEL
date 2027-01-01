import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router";
import EventsPage from "@/features/campaigns/pages/events-page";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  useCampaignEvents: vi.fn(),
  create: vi.fn(),
}));

vi.mock("@/features/campaigns/hooks/use-campaign-events", () => ({
  useCampaignEvents: mocks.useCampaignEvents,
}));

describe("EventsPage", () => {
  function renderPage() {
    return render(
      <HelmetProvider>
        <MemoryRouter>
          <EventsPage />
        </MemoryRouter>
      </HelmetProvider>,
    );
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    mocks.useCampaignEvents.mockReturnValue({
      events: [],
      campaignOptions: [{ id_campaign: "campaign-1", title: "Campagne Hiver" }],
      loading: false,
      error: "",
      reload: vi.fn(),
      create: mocks.create,
      update: vi.fn(),
      remove: vi.fn(),
    });
    mocks.create.mockResolvedValue(undefined);
  });

  it.each([
    ["en", "Events"],
    ["fr", "Événements"],
    ["ar", "الفعاليات"],
  ])("translates the events page in %s", async (locale, expected) => {
    await i18n.changeLanguage(locale);

    renderPage();

    expect(screen.getByRole("heading", { name: expected })).toBeInTheDocument();
  });

  it.each([
    ["fr", "Nouvel événement", "Objectif (DA)", "Dons en nature"],
    ["en", "New event", "Goal (DZD)", "In-kind donations"],
    ["ar", "فعالية جديدة", "الهدف (دج)", "تبرعات عينية"],
  ])("localizes donation options and currency in %s", async (locale, createLabel, goalLabel, donationTypeLabel) => {
    await i18n.changeLanguage(locale);
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: createLabel }));

    expect(screen.getByText(goalLabel)).toBeInTheDocument();
    expect(screen.getByRole("option", { name: donationTypeLabel })).toHaveValue("Nature");
  });

  it("opens the event form with localized campaign choices", () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Nouvel événement" }));

    expect(screen.getByText("Informations opérationnelles de l'événement.")).toBeInTheDocument();
    expect(screen.getByText("Sélectionner une campagne")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Campagne Hiver" })).toBeInTheDocument();
    expect(screen.getByText("Types de dons attendus")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Dons en nature" })).toHaveValue("Nature");
    expect(screen.getByRole("option", { name: "Dons financiers et en nature" })).toHaveValue("Mixed");
    expect(screen.getByRole("option", { name: "Dons financiers" })).toHaveValue("Finnancial");
  });

  it("shows the associated campaign in each event row", () => {
    mocks.useCampaignEvents.mockReturnValue({
      events: [{
        id_event: "event-1",
        id_campaign: "campaign-1",
        title: "Collecte hivernale",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      }],
      campaignOptions: [{ id_campaign: "campaign-1", title: "Campagne Hiver" }],
      loading: false,
      error: "",
      reload: vi.fn(),
      create: mocks.create,
      update: vi.fn(),
      remove: vi.fn(),
    });

    renderPage();

    expect(screen.getByRole("columnheader", { name: "Campagne" })).toBeInTheDocument();
    expect(screen.getByText("Campagne Hiver")).toBeInTheDocument();
  });

  it("sends the backend enum value when saving a donation type", async () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Nouvel événement" }));
    fireEvent.change(screen.getByLabelText("Campagne *"), {
      target: { value: "campaign-1" },
    });
    fireEvent.change(screen.getByLabelText("Types de dons attendus"), {
      target: { value: "Finnancial" },
    });
    fireEvent.change(screen.getByLabelText("Titre *"), {
      target: { value: "Collecte hivernale" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await waitFor(() => {
      expect(mocks.create).toHaveBeenCalledWith("campaign-1", expect.objectContaining({
        title: "Collecte hivernale",
        expected_donation_types: "Finnancial",
      }));
    });
  });
});

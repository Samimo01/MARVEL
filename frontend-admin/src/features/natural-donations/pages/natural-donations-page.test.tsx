import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import NaturalDonationsPage from "@/features/natural-donations/pages/natural-donations-page";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  useNaturalDonations: vi.fn(),
  validate: vi.fn(),
  reject: vi.fn(),
  stockIn: vi.fn(),
  reload: vi.fn(),
  getDetail: vi.fn(),
  planCollection: vi.fn(),
  updateReception: vi.fn(),
}));

vi.mock("@/features/natural-donations/hooks/use-natural-donations", () => ({
  useNaturalDonations: mocks.useNaturalDonations,
}));

const donation = {
  id_don_n: "donation-1",
  status: "Declare",
  recovery_mode: "Collect",
  collection_address: "12 rue du Test",
  created_at: "2026-01-01T10:00:00Z",
  canValidate: true,
  canReject: true,
  canStockIn: true,
  canPlan: false,
};

const detail = {
  ...donation,
  status: "valid",
  items: [{
    id_nat: "item-1",
    description: "Cartons",
    declared_quantity: 3,
  }],
};

describe("NaturalDonationsPage", () => {
  function renderPage() {
    return render(
      <MemoryRouter>
        <NaturalDonationsPage />
      </MemoryRouter>,
    );
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    mocks.useNaturalDonations.mockReturnValue({
      rows: [donation],
      loading: false,
      error: "",
      validate: mocks.validate,
      reject: mocks.reject,
      stockIn: mocks.stockIn,
      reload: mocks.reload,
      getDetail: mocks.getDetail,
      planCollection: mocks.planCollection,
      updateReception: mocks.updateReception,
    });
    mocks.validate.mockResolvedValue(undefined);
    mocks.reject.mockResolvedValue(undefined);
    mocks.stockIn.mockResolvedValue(undefined);
    mocks.getDetail.mockResolvedValue(detail);
    vi.spyOn(window, "prompt").mockReturnValue("Refus justifié");
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("validates, rejects and records stock intake with user confirmation", async () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Valider" }));
    await waitFor(() =>
      expect(mocks.validate).toHaveBeenCalledWith("donation-1"),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Don en nature validé.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Refuser" }));
    await waitFor(() =>
      expect(mocks.reject).toHaveBeenCalledWith(
        "donation-1",
        "Refus justifié",
      ),
    );
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("status")
          .some((toast) => toast.textContent === "Don en nature refusé."),
      ).toBe(true),
    );

    fireEvent.click(screen.getByRole("button", { name: "Entrée en stock" }));
    await waitFor(() =>
      expect(mocks.stockIn).toHaveBeenCalledWith("donation-1"),
    );
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("status")
          .some((toast) => toast.textContent === "Articles ajoutés au stock."),
      ).toBe(true),
    );
    expect(window.confirm).toHaveBeenCalledWith(
      "Confirmer l'entrée en stock des articles conformes ?",
    );
  });

  it("does not record stock intake when confirmation is declined", () => {
    vi.mocked(window.confirm).mockReturnValue(false);
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Entrée en stock" }));

    expect(mocks.stockIn).not.toHaveBeenCalled();
  });

  it("loads and displays donation details", async () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Détail" }));

    expect(await screen.findByText("Articles déclarés, réception et planification de collecte.")).toBeInTheDocument();
    expect(await screen.findByText("Cartons")).toBeInTheDocument();
    expect(mocks.getDetail).toHaveBeenCalledWith("donation-1");
  });

  it("shows list errors and retries loading", () => {
    mocks.useNaturalDonations.mockReturnValue({
      ...mocks.useNaturalDonations(),
      error: "Service indisponible.",
    });
    renderPage();

    expect(screen.getByRole("alert")).toHaveTextContent("Service indisponible.");
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(mocks.reload).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["en", "In-kind donations"],
    ["fr", "Dons en nature"],
    ["ar", "التبرعات العينية"],
  ])("translates the page heading in %s", async (locale, expected) => {
    await i18n.changeLanguage(locale);

    renderPage();

    expect(screen.getByRole("heading", { name: expected })).toBeInTheDocument();
  });
});

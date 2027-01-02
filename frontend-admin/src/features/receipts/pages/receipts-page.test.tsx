import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import ReceiptsPage from "@/features/receipts/pages/receipts-page";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  useReceipts: vi.fn(),
  reload: vi.fn(),
  openReceipt: vi.fn(),
}));

vi.mock("@/features/receipts/hooks/use-receipts", () => ({
  useReceipts: mocks.useReceipts,
}));

const receipt = {
  id_don_f: "donation-1",
  amount: 2500,
  status: "Success",
  created_at: "2026-01-01T10:00:00Z",
  paid_at: "2026-01-02T10:00:00Z",
  is_anonymous: false,
  id_campaign: "campaign-1",
  canDownload: true,
};

describe("ReceiptsPage", () => {
  function renderPage() {
    return render(
      <MemoryRouter>
        <ReceiptsPage />
      </MemoryRouter>,
    );
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    mocks.useReceipts.mockReturnValue({
      rows: [receipt],
      loading: false,
      error: "",
      reload: mocks.reload,
      openReceipt: mocks.openReceipt,
    });
    mocks.openReceipt.mockResolvedValue(undefined);
  });

  it.each([
    ["fr", "Reçus", "Référence du don", "Afficher le PDF", "Réussi"],
    ["en", "Receipts", "Donation reference", "View PDF", "Successful"],
    ["ar", "الإيصالات", "مرجع التبرع", "عرض PDF", "ناجح"],
  ])("translates the receipt page in %s", async (locale, title, reference, action, status) => {
    await i18n.changeLanguage(locale);
    renderPage();

    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.getByText(reference)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: action })).toBeInTheDocument();
    expect(screen.getByText(status)).toBeInTheDocument();
  });

  it("opens a receipt and displays success feedback", async () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Afficher le PDF" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Reçu PDF ouvert dans un nouvel onglet.",
    );
    expect(mocks.openReceipt).toHaveBeenCalledWith("donation-1");
  });

  it("shows receipt-opening and list errors with their respective actions", async () => {
    mocks.useReceipts.mockReturnValue({
      ...mocks.useReceipts(),
      error: "Liste indisponible.",
    });
    mocks.openReceipt.mockRejectedValue(new Error("Fenêtre bloquée."));
    renderPage();

    expect(screen.getByRole("alert")).toHaveTextContent("Liste indisponible.");
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    fireEvent.click(screen.getByRole("button", { name: "Afficher le PDF" }));

    await waitFor(() =>
      expect(
        screen.getAllByRole("alert").some((alert) =>
          alert.textContent?.includes("Fenêtre bloquée."),
        ),
      ).toBe(true),
    );
    expect(mocks.reload).toHaveBeenCalledTimes(1);
  });
});

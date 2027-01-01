import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { HelmetProvider } from "react-helmet-async";
import CollectsPage from "@/features/collects/pages/collects-page";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  useCollects: vi.fn(),
  confirm: vi.fn(),
  reload: vi.fn(),
  updateCollect: vi.fn(),
}));

vi.mock("@/features/collects/hooks/use-collects", () => ({
  useCollects: mocks.useCollects,
}));

const collect = {
  id_collect: "collect-1",
  place: "12 rue du Test",
  planned_at: "2026-01-10T10:00:00Z",
  status: "Planned",
  id_user: "user-1",
  canConfirm: true,
};

describe("CollectsPage", () => {
  function renderPage() {
    return render(
      <HelmetProvider>
        <MemoryRouter>
          <CollectsPage />
        </MemoryRouter>
      </HelmetProvider>,
    );
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    mocks.useCollects.mockReturnValue({
      rows: [collect],
      loading: false,
      error: "",
      confirm: mocks.confirm,
      reload: mocks.reload,
      updateCollect: mocks.updateCollect,
    });
    mocks.confirm.mockResolvedValue(undefined);
    mocks.updateCollect.mockResolvedValue(undefined);
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it.each([
    ["fr", "Collectes", "Confirmer la collecte"],
    ["en", "Collections", "Confirm collection"],
    ["ar", "عمليات الجمع", "تأكيد عملية الجمع"],
  ])("translates collection actions in %s", async (locale, title, confirmLabel) => {
    await i18n.changeLanguage(locale);
    renderPage();

    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: confirmLabel })).toBeInTheDocument();
  });

  it("confirms a collection only after user confirmation", async () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Confirmer la collecte" }));
    await waitFor(() => expect(mocks.confirm).toHaveBeenCalledWith("collect-1"));
    expect(window.confirm).toHaveBeenCalledWith(
      "Confirmer la réception de cette collecte ?",
    );
    expect(await screen.findByText("Collecte confirmée.")).toBeInTheDocument();

    vi.mocked(window.confirm).mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Confirmer la collecte" }));
    expect(mocks.confirm).toHaveBeenCalledTimes(1);
  });

  it("edits the planned date and place", async () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    const dateInput = document.body.querySelector<HTMLInputElement>(
      'input[type="datetime-local"]',
    );
    expect(dateInput).not.toBeNull();
    if (dateInput) {
      fireEvent.change(dateInput, { target: { value: "2026-01-12T14:30" } });
    }
    fireEvent.change(screen.getByPlaceholderText("Lieu de collecte"), {
      target: { value: "  Nouvelle adresse  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await waitFor(() =>
      expect(mocks.updateCollect).toHaveBeenCalledWith("collect-1", {
        planned_at: new Date("2026-01-12T14:30").toISOString(),
        place: "Nouvelle adresse",
      }),
    );
    expect(await screen.findByText("Collecte mise à jour.")).toBeInTheDocument();
  });

  it("shows update failures and allows retrying a list error", async () => {
    mocks.useCollects.mockReturnValue({
      ...mocks.useCollects(),
      error: "Collectes indisponibles.",
    });
    mocks.updateCollect.mockRejectedValue(new Error("Modification refusée."));
    renderPage();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Collectes indisponibles.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(mocks.reload).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    expect(await screen.findByText("Modification refusée.")).toBeInTheDocument();
  });
});

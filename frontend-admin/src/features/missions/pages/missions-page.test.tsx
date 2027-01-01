import { fireEvent, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router";
import MissionsPage from "@/features/missions/pages/missions-page";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  useMissions: vi.fn(),
  useMissionFormOptions: vi.fn(),
}));

vi.mock("@/features/missions/hooks/use-missions", () => ({
  useMissions: mocks.useMissions,
}));
vi.mock("@/features/missions/hooks/use-mission-form-options", () => ({
  useMissionFormOptions: mocks.useMissionFormOptions,
}));

describe("MissionsPage", () => {
  function renderPage() {
    return render(
      <HelmetProvider>
        <MemoryRouter>
          <MissionsPage />
        </MemoryRouter>
      </HelmetProvider>,
    );
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    mocks.useMissions.mockReturnValue({
      rows: [],
      loading: false,
      error: "",
      publish: vi.fn(),
      complete: vi.fn(),
      cancel: vi.fn(),
      reload: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
      getDetail: vi.fn(),
      getSignIns: vi.fn(),
      setSignInValidation: vi.fn(),
    });
    mocks.useMissionFormOptions.mockReturnValue({
      events: [],
      eventsError: "",
      eventsLoading: false,
      reloadEvents: vi.fn(),
      collects: [],
      collectsError: "",
      collectsLoading: false,
      reloadCollects: vi.fn(),
    });
  });

  it.each([
    ["fr", "Missions", "Nouvelle mission"],
    ["en", "Missions", "New mission"],
    ["ar", "المهام", "مهمة جديدة"],
  ])("translates the missions page in %s", async (locale, title, createLabel) => {
    await i18n.changeLanguage(locale);
    renderPage();

    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: createLabel })).toBeInTheDocument();
  });

  it("opens the mission form with translated labels", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Nouvelle mission" }));

    expect(screen.getByRole("heading", { name: "Créer une mission" })).toBeInTheDocument();
    expect(screen.getByLabelText("Compétences requises")).toBeInTheDocument();
    expect(screen.getByLabelText("Collecte (facultatif)")).toBeInTheDocument();
  });
});

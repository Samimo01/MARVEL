import { fireEvent, render, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router";
import i18n from "@/i18n/config";
import DashboardPage from "@/features/dashboard/pages/dashboard-page";

const mocks = vi.hoisted(() => ({
  useDashboard: vi.fn(),
}));

vi.mock("@/features/dashboard/hooks/use-dashboard", () => ({
  useDashboard: mocks.useDashboard,
}));

vi.mock("@/features/dashboard/components/donation-chart", () => ({
  default: ({ natural }: { natural: { category: string }[] }) => (
    <div>
      Graphiques du tableau de bord
      {natural.map((item) => (
        <span key={item.category}>{item.category}</span>
      ))}
    </div>
  ),
}));

const dashboard = {
  generated_at: "2026-12-30T00:00:00Z",
  financial_donations: {
    total_amount: "125000",
    count: 4,
    daily: [],
    monthly: [],
    yearly: [],
  },
  natural_donations: {
    declared_count: 7,
    by_category: [{ id_object: "food", name: "Nourriture", quantity: "7", percentage: 100 }],
  },
  campaigns: { active_count: 2 },
  pending_actions: {
    total: 3,
    help_requests: 1,
    volunteer_requests: 1,
    natural_donations_to_validate: 1,
    sign_ins_to_validate: 0,
  },
  recent_activity: [
    {
      title: "Don financier reçu",
      subtitle: "Campagne Hiver",
      occurred_at: "2026-12-30T00:00:00Z",
      status: "Declare",
      entity_type: "natural_don" as const,
      entity_id: "activity-1",
    },
  ],
};

function renderPage() {
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </HelmetProvider>,
  );
}

describe("DashboardPage", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
  });

  it("shows loading placeholders", () => {
    mocks.useDashboard.mockReturnValue({
      data: null,
      available: ["admin"],
      selected: "admin",
      loading: true,
      error: null,
      reload: vi.fn(),
      selectDashboard: vi.fn(),
    });

    renderPage();

    expect(screen.getByText("Chargement…")).toBeInTheDocument();
  });

  it("does not show the administrator dashboard while a role dashboard is loading", () => {
    mocks.useDashboard.mockReturnValue({
      data: null,
      available: ["stock_manager"],
      selected: "stock_manager",
      loading: true,
      error: null,
      reload: vi.fn(),
      selectDashboard: vi.fn(),
    });

    renderPage();

    expect(screen.getByText("Chargement…")).toBeInTheDocument();
    expect(screen.queryByText("Activité récente")).not.toBeInTheDocument();
    expect(screen.queryByText("Dons financiers")).not.toBeInTheDocument();
  });

  it("renders dashboard statistics and recent activity", () => {
    mocks.useDashboard.mockReturnValue({
      data: dashboard,
      available: ["admin"],
      selected: "admin",
      loading: false,
      error: null,
      reload: vi.fn(),
      selectDashboard: vi.fn(),
    });

    renderPage();

    expect(screen.getByText(/125\s+000 DA/)).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Nouveau don en nature déclaré")).toBeInTheDocument();
    expect(screen.getByText("Campagne Hiver")).toBeInTheDocument();
    expect(screen.getByText("Déclaré")).toBeInTheDocument();
  });

  it("shows an API error and retries", () => {
    const reload = vi.fn();
    mocks.useDashboard.mockReturnValue({
      data: null,
      available: ["admin"],
      selected: "admin",
      loading: false,
      error: { kind: "unexpected" },
      reload,
      selectDashboard: vi.fn(),
    });

    renderPage();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Impossible de charger le tableau de bord.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("shows the empty recent activity state", () => {
    mocks.useDashboard.mockReturnValue({
      data: { ...dashboard, recent_activity: [] },
      available: ["admin"],
      selected: "admin",
      loading: false,
      error: null,
      reload: vi.fn(),
      selectDashboard: vi.fn(),
    });

    renderPage();

    expect(screen.getByText("Aucune activité récente.")).toBeInTheDocument();
  });

  it.each([
    ["en", "Food"],
    ["fr", "Nourriture"],
    ["ar", "طعام"],
  ])("translates raw donation categories in %s", async (locale, expected) => {
    await i18n.changeLanguage(locale);
    mocks.useDashboard.mockReturnValue({
      data: dashboard,
      available: ["admin"],
      selected: "admin",
      loading: false,
      error: null,
      reload: vi.fn(),
      selectDashboard: vi.fn(),
    });

    renderPage();

    expect(screen.getByText(expected)).toBeInTheDocument();
  });
});

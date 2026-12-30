import { fireEvent, render, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router";
import DashboardPage from "@/features/dashboard/pages/dashboard-page";

const mocks = vi.hoisted(() => ({
  useDashboard: vi.fn(),
}));

vi.mock("@/features/dashboard/hooks/use-dashboard", () => ({
  useDashboard: mocks.useDashboard,
}));

vi.mock("@/features/dashboard/components/donation-chart", () => ({
  default: () => <div>Graphiques du tableau de bord</div>,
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
      status: "received",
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
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows loading placeholders", () => {
    mocks.useDashboard.mockReturnValue({
      data: null,
      loading: true,
      error: "",
      reload: vi.fn(),
    });

    renderPage();

    expect(screen.getByText("Chargement…")).toBeInTheDocument();
  });

  it("renders dashboard statistics and recent activity", () => {
    mocks.useDashboard.mockReturnValue({
      data: dashboard,
      loading: false,
      error: "",
      reload: vi.fn(),
    });

    renderPage();

    expect(screen.getByText("125 000 DA")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Don financier reçu")).toBeInTheDocument();
    expect(screen.getByText("Campagne Hiver")).toBeInTheDocument();
  });

  it("shows an API error and retries", () => {
    const reload = vi.fn();
    mocks.useDashboard.mockReturnValue({
      data: null,
      loading: false,
      error: "Impossible de charger le tableau de bord.",
      reload,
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
      loading: false,
      error: "",
      reload: vi.fn(),
    });

    renderPage();

    expect(screen.getByText("Aucune activité récente.")).toBeInTheDocument();
  });
});

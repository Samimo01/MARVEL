import { screen } from "@testing-library/react";
import TreasuryPage from "@/features/treasury/pages/treasury-page";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  useTreasury: vi.fn(),
  reload: vi.fn(),
  exportTreasury: vi.fn(),
  getFund: vi.fn(),
  getTreasuryEvent: vi.fn(),
  listExpenses: vi.fn(),
  createExpense: vi.fn(),
  updateExpense: vi.fn(),
}));

vi.mock("@/features/treasury/hooks/use-treasury", () => ({
  useTreasury: mocks.useTreasury,
}));

function createTreasuryResource() {
  return {
    budget: null,
    funds: [],
    events: [],
    eventsLoading: false,
    eventsError: "",
    loading: false,
    error: "",
    reload: mocks.reload,
    export: mocks.exportTreasury,
    getFund: mocks.getFund,
    getTreasuryEvent: mocks.getTreasuryEvent,
    listExpenses: mocks.listExpenses,
    createExpense: mocks.createExpense,
    updateExpense: mocks.updateExpense,
  };
}

describe("TreasuryPage", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    mocks.useTreasury.mockReturnValue(createTreasuryResource());
  });

  it.each([
    ["fr", "Trésorerie", "Opérations financières", "Nouvelle dépense", "Dons reçus"],
    ["en", "Treasury", "Financial transactions", "New expense", "Donations received"],
    ["ar", "الخزينة", "العمليات المالية", "نفقة جديدة", "التبرعات المستلمة"],
  ])("translates the treasury page in %s", async (locale, heading, table, action, budgetLabel) => {
    await i18n.changeLanguage(locale);
    mocks.useTreasury.mockReturnValue({
      ...createTreasuryResource(),
      budget: {
        total_donations: 125000,
        total_income: 50000,
        total_expenses: 30000,
        balance: 145000,
      },
    });
    render(<TreasuryPage />);

    expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
    expect(screen.getByText(table)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: action })).toBeInTheDocument();
    expect(screen.getByText(budgetLabel)).toBeInTheDocument();
  });
});

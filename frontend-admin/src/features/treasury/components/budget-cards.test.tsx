import { render, screen } from "@testing-library/react";
import BudgetCards from "@/features/treasury/components/budget-cards";
import i18n from "@/i18n/config";

describe("BudgetCards", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders and formats budget totals", () => {
    render(
      <BudgetCards
        budget={{
          total_donations: "125000",
          total_income: "50000",
          total_expenses: "30000",
          balance: "145000",
        }}
      />,
    );

    expect(screen.getByText("Dons reçus")).toBeInTheDocument();
    expect(screen.getByText("125 000 DA")).toBeInTheDocument();
    expect(screen.getByText("145 000 DA")).toBeInTheDocument();
  });
});

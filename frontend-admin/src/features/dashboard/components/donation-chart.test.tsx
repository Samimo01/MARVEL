import { render, screen } from "@testing-library/react";
import DonationChart from "@/features/dashboard/components/donation-chart";

vi.mock("@/i18n", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("react-apexcharts", () => ({
  default: ({ type }: { type: string }) => (
    <div data-testid={`apex-chart-${type}`} />
  ),
}));

describe("DonationChart", () => {
  it("shows loading states for both charts", () => {
    render(
      <DonationChart
        financial={[]}
        natural={[]}
        locale="fr"
        showFinancial
        showNatural
        loading
      />,
    );

    expect(screen.getAllByRole("status")).toHaveLength(2);
  });

  it("shows empty states when no data is available", () => {
    render(
      <DonationChart
        financial={[]}
        natural={[]}
        locale="fr"
        showFinancial
        showNatural
        loading={false}
      />,
    );

    expect(
      screen.getByText("financialChart.empty"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("naturalChart.empty"),
    ).toBeInTheDocument();
  });

  it("renders charts when financial and natural values exist", () => {
    render(
      <DonationChart
        financial={[{ month: "Décembre", amount: 125000 }]}
        natural={[{ category: "Nourriture", quantity: 12 }]}
        locale="fr"
        showFinancial
        showNatural
        loading={false}
      />,
    );

    expect(screen.getByTestId("apex-chart-area")).toBeInTheDocument();
    expect(screen.getByTestId("apex-chart-donut")).toBeInTheDocument();
  });
});

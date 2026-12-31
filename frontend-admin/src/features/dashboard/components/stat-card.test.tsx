import { render, screen } from "@testing-library/react";
import StatCard from "@/features/dashboard/components/stat-card";

describe("StatCard", () => {
  it("renders a dashboard statistic", () => {
    render(
      <StatCard
        label="Dons financiers"
        value="125 000 DA"
        helper="4 dons enregistrés"
        icon="↗"
      />,
    );

    expect(screen.getByText("Dons financiers")).toBeInTheDocument();
    expect(screen.getByText("125 000 DA")).toBeInTheDocument();
    expect(screen.getByText("4 dons enregistrés")).toBeInTheDocument();
  });
});

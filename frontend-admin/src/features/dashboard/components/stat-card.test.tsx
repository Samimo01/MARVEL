import { render, screen } from "@testing-library/react";
import StatCard from "@/features/dashboard/components/stat-card";
import { HandCoins } from "lucide-react";

describe("StatCard", () => {
  it("renders a dashboard statistic", () => {
    render(
      <StatCard
        label="Dons financiers"
        value="125 000 DA"
        helper="4 dons enregistrés"
        icon={<HandCoins aria-hidden="true" />}
      />,
    );

    expect(screen.getByText("Dons financiers")).toBeInTheDocument();
    expect(screen.getByText("125 000 DA")).toBeInTheDocument();
    expect(screen.getByText("4 dons enregistrés")).toBeInTheDocument();
  });
});

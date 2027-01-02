import { render, screen } from "@testing-library/react";
import FundDetailDialog from "@/features/treasury/components/fund-detail-dialog";
import i18n from "@/i18n/config";

describe("FundDetailDialog", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders loading and error states", () => {
    const { rerender } = render(
      <FundDetailDialog
        open
        onOpenChange={vi.fn()}
        fund={null}
        eventName={null}
        eventNameError=""
        loading
        error=""
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Chargement");

    rerender(
      <FundDetailDialog
        open
        onOpenChange={vi.fn()}
        fund={null}
        eventName={null}
        eventNameError=""
        loading={false}
        error="Impossible de charger l’opération."
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Impossible de charger l’opération.",
    );
  });

  it("renders a fund with event name and proof", () => {
    render(
      <FundDetailDialog
        open
        onOpenChange={vi.fn()}
        fund={{
          id_fund: "fund-1",
          amount: "-300",
          category: "Transport",
          transaction_at: "2026-01-01T10:00:00Z",
          justificative: "FACTURE-1",
          id_event: "event-1",
        }}
        eventName="Collecte Hiver"
        eventNameError=""
        loading={false}
        error=""
      />,
    );

    expect(screen.getByText("fund-1")).toBeInTheDocument();
    expect(screen.getByText("-300 DA")).toBeInTheDocument();
    expect(screen.getByText("Collecte Hiver")).toBeInTheDocument();
    expect(screen.getByText("FACTURE-1")).toBeInTheDocument();
  });
});

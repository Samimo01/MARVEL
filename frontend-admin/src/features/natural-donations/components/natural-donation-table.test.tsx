import { fireEvent, render, screen } from "@testing-library/react";
import NaturalDonationTable from "@/features/natural-donations/components/natural-donation-table";
import i18n from "@/i18n/config";

const donation = {
  id_don_n: "donation-1234",
  status: "Declare",
  recovery_mode: "Collect",
  collection_address: "12 rue du Test",
  created_at: "2026-01-01T10:00:00Z",
  canValidate: true,
  canReject: true,
  canStockIn: true,
  canPlan: true,
};

describe("NaturalDonationTable", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders donation details and invokes available actions", () => {
    const callbacks = {
      onValidate: vi.fn(),
      onReject: vi.fn(),
      onStockIn: vi.fn(),
      onDetail: vi.fn(),
      onPlan: vi.fn(),
    };
    render(
      <NaturalDonationTable
        rows={[donation]}
        loading={false}
        {...callbacks}
      />,
    );

    expect(screen.getByText(/donation/)).toBeInTheDocument();
    expect(screen.getByText("12 rue du Test")).toBeInTheDocument();
    expect(screen.getByText("Déclaré")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Valider" }));
    fireEvent.click(screen.getByRole("button", { name: "Refuser" }));
    fireEvent.click(screen.getByRole("button", { name: "Entrée en stock" }));
    fireEvent.click(screen.getByRole("button", { name: "Autres actions" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Planifier" }));
    fireEvent.click(screen.getByRole("button", { name: "Détail" }));

    expect(callbacks.onValidate).toHaveBeenCalledWith("donation-1234");
    expect(callbacks.onReject).toHaveBeenCalledWith("donation-1234");
    expect(callbacks.onStockIn).toHaveBeenCalledWith("donation-1234");
    expect(callbacks.onPlan).toHaveBeenCalledWith(donation);
    expect(callbacks.onDetail).toHaveBeenCalledWith("donation-1234");
  });

  it("hides status-dependent actions when they are not allowed", () => {
    render(
      <NaturalDonationTable
        rows={[{
          ...donation,
          canValidate: false,
          canReject: false,
          canStockIn: false,
          canPlan: false,
        }]}
        loading={false}
        onValidate={vi.fn()}
        onReject={vi.fn()}
        onStockIn={vi.fn()}
        onDetail={vi.fn()}
        onPlan={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: "Valider" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Refuser" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Entrée en stock" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Planifier" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Détail" })).toBeInTheDocument();
  });
});

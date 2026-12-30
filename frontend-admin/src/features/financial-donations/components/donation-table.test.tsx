import { fireEvent, render, screen } from "@testing-library/react";
import DonationTable from "@/features/financial-donations/components/donation-table";

const successfulDonation = {
  id_don_f: "donation-success-1234",
  amount: "1500",
  status: "Success",
  created_at: "2026-01-01T10:00:00Z",
  is_anonymous: true,
  id_campaign: "campaign-1",
  canDownloadReceipt: true,
};

describe("DonationTable", () => {
  it("renders donation details and invokes detail and receipt actions", () => {
    const callbacks = {
      onDetail: vi.fn(),
      onReceipt: vi.fn(),
    };
    render(
      <DonationTable
        rows={[successfulDonation]}
        loading={false}
        {...callbacks}
      />,
    );

    expect(screen.getByText(/donation/)).toBeInTheDocument();
    expect(screen.getByText(/1\s*500\s*DA/)).toBeInTheDocument();
    expect(screen.getByText("Anonyme")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Détail" }));
    fireEvent.click(screen.getByRole("button", { name: "Afficher le reçu" }));

    expect(callbacks.onDetail).toHaveBeenCalledWith("donation-success-1234");
    expect(callbacks.onReceipt).toHaveBeenCalledWith("donation-success-1234");
  });

  it("disables receipt access for a donation that is not successful", () => {
    render(
      <DonationTable
        rows={[{ ...successfulDonation, canDownloadReceipt: false }]}
        loading={false}
        onDetail={vi.fn()}
        onReceipt={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Afficher le reçu" })).toBeDisabled();
  });
});

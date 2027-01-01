import { fireEvent, render, screen } from "@testing-library/react";
import DonationTable from "@/features/financial-donations/components/donation-table";
import i18n from "@/i18n/config";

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
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders donation details and invokes detail and receipt actions", () => {
    const callbacks = {
      onDetail: vi.fn(),
      onReceipt: vi.fn(),
    };
    render(
      <DonationTable
        rows={[successfulDonation]}
        campaigns={[{ id_campaign: "campaign-1", title: "Campagne Hiver" }]}
        loading={false}
        {...callbacks}
      />,
    );

    expect(screen.getByText(/donation/)).toBeInTheDocument();
    expect(screen.getByText(/1\s*500\s*DA/)).toBeInTheDocument();
    expect(screen.getByText("Anonyme")).toBeInTheDocument();
    expect(screen.getByText("Réussi")).toBeInTheDocument();
    expect(screen.getByText("Campagne Hiver")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Détail" }));
    fireEvent.click(screen.getByRole("button", { name: "Afficher le reçu" }));

    expect(callbacks.onDetail).toHaveBeenCalledWith("donation-success-1234");
    expect(callbacks.onReceipt).toHaveBeenCalledWith("donation-success-1234");
  });

  it("disables receipt access for a donation that is not successful", () => {
    render(
      <DonationTable
        rows={[{ ...successfulDonation, canDownloadReceipt: false }]}
        campaigns={[]}
        loading={false}
        onDetail={vi.fn()}
        onReceipt={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Afficher le reçu" })).toBeDisabled();
  });

  it("translates failed donation status without changing unknown status values", () => {
    render(
      <DonationTable
        rows={[
          { ...successfulDonation, status: "Failure", canDownloadReceipt: false },
          { ...successfulDonation, id_don_f: "donation-unknown", status: "Custom" },
        ]}
        campaigns={[]}
        loading={false}
        onDetail={vi.fn()}
        onReceipt={vi.fn()}
      />,
    );

    expect(screen.getByText("Échoué")).toBeInTheDocument();
    expect(screen.getByText("Custom")).toBeInTheDocument();
  });
});

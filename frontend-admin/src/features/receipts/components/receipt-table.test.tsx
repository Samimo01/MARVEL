import { fireEvent, render, screen } from "@testing-library/react";
import ReceiptTable from "@/features/receipts/components/receipt-table";
import i18n from "@/i18n/config";

const receipt = {
  id_don_f: "donation-123",
  amount: "2500",
  status: "Success",
  created_at: "2026-01-01T10:00:00Z",
  paid_at: "2026-01-02T10:00:00Z",
  is_anonymous: true,
  id_campaign: "campaign-1",
  canDownload: true,
};

describe("ReceiptTable", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders receipt details and opens the selected PDF", () => {
    const onOpen = vi.fn();
    render(<ReceiptTable rows={[receipt]} loading={false} onOpen={onOpen} />);

    expect(screen.getByText("donation-123")).toBeInTheDocument();
    expect(screen.getByText("Anonyme")).toBeInTheDocument();
    expect(screen.getByText(/2\s*500\s*DA/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Afficher le PDF" }));

    expect(onOpen).toHaveBeenCalledWith("donation-123");
  });

  it("disables PDF access when the donation cannot be downloaded", () => {
    render(
      <ReceiptTable
        rows={[{ ...receipt, canDownload: false }]}
        loading={false}
        onOpen={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Afficher le PDF" }),
    ).toBeDisabled();
  });

  it("shows a dash when the payment date is unavailable", () => {
    render(
      <ReceiptTable
        rows={[{ ...receipt, paid_at: null }]}
        loading={false}
        onOpen={vi.fn()}
      />,
    );

    expect(screen.getByText("—")).toBeInTheDocument();
  });
});

import { render, screen } from "@testing-library/react";
import DonationDetailDialog from "@/features/financial-donations/components/donation-detail-dialog";
import i18n from "@/i18n/config";

describe("DonationDetailDialog", () => {
  const onOpenChange = vi.fn();

  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
  });

  it("shows loading and error states", () => {
    const { rerender } = render(
      <DonationDetailDialog
        open
        onOpenChange={onOpenChange}
        donation={null}
        paymentStatus={null}
        loading
        error=""
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Chargement");

    rerender(
      <DonationDetailDialog
        open
        onOpenChange={onOpenChange}
        donation={null}
        paymentStatus={null}
        loading={false}
        error="Impossible de charger le don."
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Impossible de charger le don.",
    );
  });

  it("renders donation and payment information", () => {
    render(
      <DonationDetailDialog
        open
        onOpenChange={onOpenChange}
        donation={{
          id_don_f: "donation-1",
          amount: "1500",
          status: "Success",
          created_at: "2026-01-01T10:00:00Z",
          is_anonymous: false,
          id_campaign: "campaign-1",
          reference_payment: "PAY-OLD",
          failure_reason: null,
        }}
        paymentStatus={{
          status: "Paid",
          reference_payment: "PAY-123",
          paid_at: "2026-01-02T10:00:00Z",
        }}
        loading={false}
        error=""
      />,
    );

    expect(screen.getByText("donation-1")).toBeInTheDocument();
    expect(screen.getByText(/1\s*500\s*DA/)).toBeInTheDocument();
    expect(screen.getByText("Réussi")).toBeInTheDocument();
    expect(screen.getByText("PAY-123")).toBeInTheDocument();
    expect(screen.getByText("campaign-1")).toBeInTheDocument();
  });
});

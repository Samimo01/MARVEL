import { render, screen } from "@testing-library/react";
import BeneficiaryDetailDialog from "@/features/beneficiaries/components/beneficiary-detail-dialog";
import i18n from "@/i18n/config";

describe("BeneficiaryDetailDialog", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders loading and errors", () => {
    const { rerender } = render(
      <BeneficiaryDetailDialog
        open
        onOpenChange={vi.fn()}
        detail={null}
        loading
        error=""
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Chargement");

    rerender(
      <BeneficiaryDetailDialog
        open
        onOpenChange={vi.fn()}
        detail={null}
        loading={false}
        error="Impossible de charger le dossier."
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Impossible de charger le dossier.",
    );
  });

  it("renders beneficiary origin and distributions", () => {
    render(
      <BeneficiaryDetailDialog
        open
        onOpenChange={vi.fn()}
        detail={{
          id_ben_file: "ben-1",
          status: "activated",
          created_at: "2026-01-01",
          beneficiary: {
            id_user: "user-1",
            firstname: "Ada",
            lastname: "Admin",
            nickname: null,
            email: "ada@example.com",
            tel: "0612345678",
          },
          origin_request: {
            id_help_req: "request-1",
            nature_need: "Nourriture",
            address: "Alger",
            request_at: "2026-01-01",
            status: "approved",
            reply_at: null,
            reason: "Besoin familial",
            help_request_type: "Collective",
            denomination: null,
            registration_number: null,
            representative_name: null,
            representative_role: null,
            public_support: null,
            number_of_people: 4,
            household_composition: null,
            employment_status: null,
            income: null,
          },
          distributions_received: [
            {
              id_distribution: "dist-1",
              id_ben_file: "ben-1",
              status: "Delivered",
              distribution_date: "2026-02-01",
              created_by: null,
              created_at: "2026-01-15",
              lines: [
                {
                  id_distribution_line: "line-1",
                  id_stock: "stock-1",
                  quantity: "12",
                },
              ],
            },
          ],
        }}
        loading={false}
        error=""
      />,
    );

    expect(screen.getByText("Ada Admin")).toBeInTheDocument();
    expect(screen.getByText("Nourriture")).toBeInTheDocument();
    expect(screen.getByText("Distribuée")).toBeInTheDocument();
    expect(screen.getByText("Acceptée")).toBeInTheDocument();
    expect(screen.getByText("Collectif")).toBeInTheDocument();
  });
});

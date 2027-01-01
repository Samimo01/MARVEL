import { render, screen } from "@testing-library/react";
import CampaignDetailDialog from "@/features/campaigns/components/campaign-detail-dialog";
import i18n from "@/i18n/config";

describe("CampaignDetailDialog", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders loading and error states", () => {
    const { rerender } = render(
      <CampaignDetailDialog
        open
        onOpenChange={vi.fn()}
        campaign={null}
        gauge={null}
        donations={[]}
        loading
        error=""
      />,
    );
    expect(screen.getByText("Chargement…")).toBeInTheDocument();

    rerender(
      <CampaignDetailDialog
        open
        onOpenChange={vi.fn()}
        campaign={null}
        gauge={null}
        donations={[]}
        loading={false}
        error="Impossible de charger la campagne."
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Impossible de charger la campagne.",
    );
  });

  it("renders gauge, closure reason and associated donations", () => {
    render(
      <CampaignDetailDialog
        open
        onOpenChange={vi.fn()}
        campaign={{
          id_campaign: "campaign-1",
          title: "Campagne Hiver",
          description: "Collecte urgente",
          status: "closed",
          closure_reason: "Objectif atteint",
        }}
        gauge={{ goal: 100000, collected: 75000, percentage: 75 }}
        donations={[{
          id_don_f: "don-1",
          amount: 75000,
          status: "Received",
          created_at: "2026-01-01T00:00:00Z",
          is_anonymous: false,
        }]}
        loading={false}
        error=""
      />,
    );

    expect(screen.getByText("Campagne Hiver")).toBeInTheDocument();
    expect(screen.getByText("Objectif atteint")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "75");
    expect(screen.getByText("Reçu")).toBeInTheDocument();
  });
});

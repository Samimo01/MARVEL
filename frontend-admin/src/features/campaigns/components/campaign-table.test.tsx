import { fireEvent, render, screen } from "@testing-library/react";
import CampaignTable from "@/features/campaigns/components/campaign-table";
import i18n from "@/i18n/config";

describe("CampaignTable", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders allowed actions and callbacks", () => {
    const callbacks = {
      onPublish: vi.fn(),
      onClose: vi.fn(),
      onDetail: vi.fn(),
      onEdit: vi.fn(),
      onDeactivate: vi.fn(),
      onDelete: vi.fn(),
    };
    const row = {
      id_campaign: "campaign-1",
      title: "Campagne Hiver",
      description: "Collecte urgente",
      goal: 100000,
      status: "Draft",
      canPublish: true,
      canClose: true,
      canDeactivate: true,
      canEdit: true,
    };
    render(<CampaignTable rows={[row]} loading={false} {...callbacks} />);

    expect(screen.getByText("Campagne Hiver")).toBeInTheDocument();
    expect(screen.getByText("Brouillon")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Publier" }));
    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    fireEvent.click(screen.getByRole("button", { name: "Détail" }));

    expect(callbacks.onPublish).toHaveBeenCalledWith("campaign-1");
    expect(callbacks.onEdit).toHaveBeenCalledWith(row);
    expect(callbacks.onDetail).toHaveBeenCalledWith("campaign-1");
  });

  it("hides management actions when permissions do not allow them", () => {
    render(
      <CampaignTable
        rows={[{
          id_campaign: "campaign-1",
          title: "Campagne",
          status: "Published",
          canPublish: false,
          canClose: false,
          canDeactivate: false,
          canEdit: false,
        }]}
        loading={false}
        onPublish={vi.fn()}
        onClose={vi.fn()}
        onDetail={vi.fn()}
        onEdit={vi.fn()}
        onDeactivate={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: "Publier" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Modifier" })).not.toBeInTheDocument();
  });
});

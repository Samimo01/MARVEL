import { fireEvent, render, screen } from "@testing-library/react";
import MissionTable from "@/features/missions/components/mission-table";
import i18n from "@/i18n/config";

describe("MissionTable", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders and invokes allowed mission actions", () => {
    const callbacks = {
      onPublish: vi.fn(),
      onComplete: vi.fn(),
      onCancel: vi.fn(),
      onDetail: vi.fn(),
      onEdit: vi.fn(),
      onDelete: vi.fn(),
    };
    const row = {
      id_mission: "mission-1",
      title: "Distribution",
      place: "Alger",
      status: "Published",
      required_skills: ["Logistique"],
      seat_number: 12,
      canManage: true,
      canPublish: false,
      canComplete: true,
      canCancel: true,
      canDelete: false,
    };
    render(<MissionTable rows={[row]} loading={false} {...callbacks} />);

    expect(screen.getByText("Distribution")).toBeInTheDocument();
    expect(screen.getByText("Publiée")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Détail / inscriptions" }));
    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    fireEvent.click(screen.getByRole("button", { name: "Terminer" }));
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(callbacks.onDetail).toHaveBeenCalledWith("mission-1");
    expect(callbacks.onEdit).toHaveBeenCalledWith(row);
    expect(callbacks.onComplete).toHaveBeenCalledWith("mission-1");
    expect(callbacks.onCancel).toHaveBeenCalledWith("mission-1");
  });

  it("hides publish and delete actions for published missions", () => {
    render(
      <MissionTable
        rows={[{
          id_mission: "mission-1",
          title: "Distribution",
          status: "Published",
          required_skills: [],
          canManage: false,
          canPublish: false,
          canComplete: false,
          canCancel: false,
          canDelete: false,
        }]}
        loading={false}
        onPublish={vi.fn()}
        onComplete={vi.fn()}
        onCancel={vi.fn()}
        onDetail={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: "Publier" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Supprimer" })).not.toBeInTheDocument();
  });
});

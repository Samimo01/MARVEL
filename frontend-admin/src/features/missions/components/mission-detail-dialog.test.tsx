import { fireEvent, render, screen } from "@testing-library/react";
import MissionDetailDialog from "@/features/missions/components/mission-detail-dialog";
import i18n from "@/i18n/config";

describe("MissionDetailDialog", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("shows loading and error states", () => {
    const { rerender } = render(
      <MissionDetailDialog
        open
        onOpenChange={vi.fn()}
        mission={null}
        signIns={[]}
        loading
        error=""
        pendingUserId={null}
        onValidationChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Chargement");

    rerender(
      <MissionDetailDialog
        open
        onOpenChange={vi.fn()}
        mission={null}
        signIns={[]}
        loading={false}
        error="Impossible de charger la mission."
        pendingUserId={null}
        onValidationChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Impossible de charger la mission.",
    );
  });

  it("filters canceled registrations and toggles validation", () => {
    const onValidationChange = vi.fn();
    render(
      <MissionDetailDialog
        open
        onOpenChange={vi.fn()}
        mission={{
          id_mission: "mission-1",
          title: "Distribution",
          status: "Published",
          required_skills: ["Logistique"],
          remaining_seats: 5,
          place: "Alger",
        }}
        signIns={[
          {
            id_user: "user-1",
            id_mission: "mission-1",
            application_date: "2026-01-01T10:00:00Z",
            is_validated: false,
            is_canceled: false,
            canceled_at: null,
            validated_at: null,
          },
          {
            id_user: "user-2",
            id_mission: "mission-1",
            application_date: "2026-01-01T10:00:00Z",
            is_validated: false,
            is_canceled: true,
            canceled_at: "2026-01-02T10:00:00Z",
            validated_at: null,
          },
        ]}
        loading={false}
        error=""
        pendingUserId={null}
        onValidationChange={onValidationChange}
      />,
    );

    expect(screen.getByText("Inscriptions (1)")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Valider" }));
    expect(onValidationChange).toHaveBeenCalledWith("user-1", true);
  });
});

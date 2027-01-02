import { fireEvent, screen } from "@testing-library/react";
import MissionDialog from "@/features/missions/components/mission-dialog";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

describe("MissionDialog", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("rejects a finish date before the start date", () => {
    render(
      <MissionDialog
        open
        onOpenChange={vi.fn()}
        mission={null}
        events={[]}
        eventsLoading={false}
        collects={[]}
        collectsLoading={false}
        onSave={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Titre/), {
      target: { value: "Distribution" },
    });
    fireEvent.change(screen.getByLabelText("Début"), {
      target: { value: "2026-06-10T10:00" },
    });
    fireEvent.change(screen.getByLabelText("Fin"), {
      target: { value: "2026-06-10T09:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "La date de fin doit être postérieure à la date de début.",
    );
  });

  it("submits normalized mission values", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <MissionDialog
        open
        onOpenChange={vi.fn()}
        mission={null}
        events={[]}
        eventsLoading={false}
        collects={[]}
        collectsLoading={false}
        onSave={onSave}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Titre/), {
      target: { value: "  Distribution  " },
    });
    fireEvent.change(screen.getByLabelText("Nombre de places"), {
      target: { value: "12" },
    });
    fireEvent.change(screen.getByLabelText("Compétences requises"), {
      target: { value: " Logistique, Premiers secours " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(await screen.findByRole("button", { name: "Enregistrer" })).toBeEnabled();
    await vi.waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(
        null,
        expect.objectContaining({
          title: "Distribution",
          seat_number: 12,
          required_skills: ["Logistique", "Premiers secours"],
        }),
      ),
    );
  });

  it("disables save for an empty title or invalid seat count", () => {
    render(
      <MissionDialog
        open
        onOpenChange={vi.fn()}
        mission={null}
        events={[]}
        eventsLoading={false}
        collects={[]}
        collectsLoading={false}
        onSave={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
  });

  it("submits the selected event and collection identifiers", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <MissionDialog
        open
        onOpenChange={vi.fn()}
        mission={null}
        events={[{ id_event: "event-1", title: "Distribution alimentaire" }]}
        eventsLoading={false}
        collects={[
          {
            id_collect: "collect-1",
            place: "Alger",
            planned_at: "2026-06-10T10:00:00Z",
            status: "Planned",
            id_user: "user-1",
          },
        ]}
        collectsLoading={false}
        onSave={onSave}
      />,
    );

    fireEvent.change(screen.getByLabelText("Événement (facultatif)"), {
      target: { value: "event-1" },
    });
    fireEvent.change(screen.getByLabelText("Collecte (facultatif)"), {
      target: { value: "collect-1" },
    });
    fireEvent.change(screen.getByLabelText(/Titre/), {
      target: { value: "Distribution" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await vi.waitFor(() =>
      expect(onSave).toHaveBeenCalledWith(
        null,
        expect.objectContaining({
          id_event: "event-1",
          id_collect: "collect-1",
        }),
      ),
    );
  });
});

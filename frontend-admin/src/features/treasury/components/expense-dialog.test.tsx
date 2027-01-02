import { fireEvent, screen } from "@testing-library/react";
import ExpenseDialog from "@/features/treasury/components/expense-dialog";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

describe("ExpenseDialog", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("requires event, amount, category and date", () => {
    render(
      <ExpenseDialog
        open
        onOpenChange={vi.fn()}
        eventId=""
        events={[]}
        eventsLoading={false}
        expense={null}
        onSave={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
  });

  it("rejects simultaneous text and image proof", () => {
    render(
      <ExpenseDialog
        open
        onOpenChange={vi.fn()}
        eventId="event-1"
        events={[{ id_event: "event-1", id_campaign: "campaign-1", title: "Collecte" }]}
        eventsLoading={false}
        expense={null}
        onSave={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Montant/), {
      target: { value: "300" },
    });
    fireEvent.change(screen.getByLabelText(/Catégorie/), {
      target: { value: "Transport" },
    });
    fireEvent.change(screen.getByLabelText(/Date de l’opération/), {
      target: { value: "2026-01-01T10:00" },
    });
    fireEvent.change(screen.getByLabelText(/Justificatif textuel/), {
      target: { value: "FACTURE-1" },
    });
    const fileInput = screen.getByLabelText(/Image du justificatif/);
    fireEvent.change(fileInput, {
      target: { files: [new File(["image"], "proof.png", { type: "image/png" })] },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Choisissez un justificatif textuel ou une image, pas les deux.",
    );
  });

  it("submits a multipart FormData expense", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <ExpenseDialog
        open
        onOpenChange={vi.fn()}
        eventId="event-1"
        events={[{ id_event: "event-1", id_campaign: "campaign-1", title: "Collecte" }]}
        eventsLoading={false}
        expense={null}
        onSave={onSave}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Montant/), { target: { value: "300" } });
    fireEvent.change(screen.getByLabelText(/Catégorie/), { target: { value: "Transport" } });
    fireEvent.change(screen.getByLabelText(/Date de l’opération/), {
      target: { value: "2026-01-01T10:00" },
    });
    fireEvent.change(screen.getByLabelText(/Justificatif textuel/), {
      target: { value: "FACTURE-1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await vi.waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const [, expenseId, formData] = onSave.mock.calls[0] as [string, string | null, FormData];
    expect(expenseId).toBeNull();
    expect(formData.get("amount")).toBe("300");
    expect(formData.get("category")).toBe("Transport");
    expect(formData.get("justificative")).toBe("FACTURE-1");
  });
});

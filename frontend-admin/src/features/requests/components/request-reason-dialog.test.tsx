import { fireEvent, screen } from "@testing-library/react";
import RequestReasonDialog from "@/features/requests/components/request-reason-dialog";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

describe("RequestReasonDialog", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("requires a non-empty reason", () => {
    render(
      <RequestReasonDialog
        open
        onOpenChange={vi.fn()}
        decision="reject"
        pending={false}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Refuser" })).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: "Motif" }), {
      target: { value: "   " },
    });
    expect(screen.getByRole("button", { name: "Refuser" })).toBeDisabled();
  });

  it("submits the trimmed reason for a rejection", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onOpenChange = vi.fn();
    render(
      <RequestReasonDialog
        open
        onOpenChange={onOpenChange}
        decision="reject"
        pending={false}
        onSubmit={onSubmit}
      />,
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Motif" }), {
      target: { value: "  Dossier incomplet  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Refuser" }));

    await vi.waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith("Dossier incomplet");
      expect(screen.getByRole("status")).toHaveTextContent("Demande refusée.");
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows submission errors and pending labels", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("Erreur API"));
    const { rerender } = render(
      <RequestReasonDialog
        open
        onOpenChange={vi.fn()}
        decision="complement"
        pending={false}
        onSubmit={onSubmit}
      />,
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Motif" }), {
      target: { value: "Document manquant" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Envoyer" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Erreur API");

    rerender(
      <RequestReasonDialog
        open
        onOpenChange={vi.fn()}
        decision="complement"
        pending
        onSubmit={onSubmit}
      />,
    );
    expect(screen.getByRole("button", { name: "Traitement…" })).toBeDisabled();
  });
});

import { fireEvent, screen } from "@testing-library/react";
import StockDialog from "@/features/stock/components/stock-dialog";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

describe("StockDialog", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("requires a title and object type for creation", () => {
    render(
      <StockDialog
        open
        onOpenChange={vi.fn()}
        stock={null}
        objectTypes={[
          {
            id_object: "object-1",
            name: "Alimentaire",
            description: null,
            is_active: true,
          },
        ]}
        onSave={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Créer" })).toBeDisabled();
  });

  it("submits normalized create payload", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <StockDialog
        open
        onOpenChange={vi.fn()}
        stock={null}
        objectTypes={[
          {
            id_object: "object-1",
            name: "Alimentaire",
            description: null,
            is_active: true,
          },
        ]}
        onSave={onSave}
      />,
    );

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "object-1" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "" }), {
      target: { value: "  Riz  " },
    });
    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Créer" }));

    await vi.waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        id_object: "object-1",
        title: "Riz",
        limit_alert: "5",
      });
      expect(screen.getByRole("status")).toHaveTextContent("Stock créé.");
    });
  });

  it("shows save errors", async () => {
    const onSave = vi.fn().mockRejectedValue(new Error("Objet introuvable."));
    render(
      <StockDialog
        open
        onOpenChange={vi.fn()}
        stock={null}
        objectTypes={[
          {
            id_object: "object-1",
            name: "Alimentaire",
            description: null,
            is_active: true,
          },
        ]}
        onSave={onSave}
      />,
    );

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "object-1" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "" }), {
      target: { value: "Riz" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Créer" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Objet introuvable.",
    );
  });
});

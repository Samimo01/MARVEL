import { fireEvent, screen } from "@testing-library/react";
import StockAdjustDialog from "@/features/stock/components/stock-adjust-dialog";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

describe("StockAdjustDialog", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("requires quantity and reason", () => {
    render(
      <StockAdjustDialog
        open
        onOpenChange={vi.fn()}
        stock={{
          id_stock: "stock-1",
          id_object: "object-1",
          title: "Riz",
          object_type: "Alimentaire",
          category: "Alimentaire",
          available_quantity: "12",
          limit_alert: "5",
        }}
        onSave={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Ajuster" })).toBeDisabled();
  });

  it("submits quantity and reason", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <StockAdjustDialog
        open
        onOpenChange={vi.fn()}
        stock={{
          id_stock: "stock-1",
          id_object: "object-1",
          title: "Riz",
          object_type: "Alimentaire",
          category: "Alimentaire",
          available_quantity: "12",
          limit_alert: "5",
        }}
        onSave={onSave}
      />,
    );

    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "20" },
    });
    fireEvent.change(screen.getByPlaceholderText("Inventaire, correction…"), {
      target: { value: "Inventaire" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ajuster" }));

    await vi.waitFor(() =>
      expect(onSave).toHaveBeenCalledWith("20", "Inventaire"),
    );
  });
});

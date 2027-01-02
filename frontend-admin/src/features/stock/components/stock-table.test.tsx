import { fireEvent, render, screen } from "@testing-library/react";
import StockTable from "@/features/stock/components/stock-table";
import i18n from "@/i18n/config";

const stock = {
  id_stock: "stock-1",
  id_object: "object-1",
  title: "Riz",
  object_type: "Alimentaire",
  category: "Alimentaire",
  available_quantity: "3",
  limit_alert: "5",
};

describe("StockTable", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders low stock and invokes stock actions", () => {
    const callbacks = {
      onDetail: vi.fn(),
      onEdit: vi.fn(),
      onAdjust: vi.fn(),
      onDelete: vi.fn(),
    };
    render(
      <StockTable rows={[stock]} loading={false} canDelete {...callbacks} />,
    );

    expect(screen.getByText("Stock faible")).toBeInTheDocument();
    expect(screen.getByText("Nourriture")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Détail" }));
    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    fireEvent.click(screen.getByRole("button", { name: "Ajuster" }));
    fireEvent.click(screen.getByRole("button", { name: "Supprimer" }));

    expect(callbacks.onDetail).toHaveBeenCalledWith(stock);
    expect(callbacks.onEdit).toHaveBeenCalledWith(stock);
    expect(callbacks.onAdjust).toHaveBeenCalledWith(stock);
    expect(callbacks.onDelete).toHaveBeenCalledWith(stock);
  });

  it("hides delete for non-administrators", () => {
    render(
      <StockTable
        rows={[stock]}
        loading={false}
        canDelete={false}
        onDetail={vi.fn()}
        onEdit={vi.fn()}
        onAdjust={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Supprimer" }),
    ).not.toBeInTheDocument();
  });
});

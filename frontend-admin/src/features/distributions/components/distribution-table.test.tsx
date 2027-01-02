import { fireEvent, render, screen } from "@testing-library/react";
import DistributionTable from "@/features/distributions/components/distribution-table";
import i18n from "@/i18n/config";

describe("DistributionTable", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders planned actions for stock managers", () => {
    const callbacks = {
      onDetail: vi.fn(),
      onEdit: vi.fn(),
      onStockOut: vi.fn(),
      onConfirm: vi.fn(),
      onCancel: vi.fn(),
    };
    const row = {
      id_distribution: "dist-1",
      id_ben_file: "ben-1",
      status: "Planned" as const,
      distribution_date: null,
      created_at: "2026-01-01",
    };
    render(
      <DistributionTable
        rows={[row]}
        beneficiaryNames={new Map([["ben-1", "Ada Admin"]])}
        loading={false}
        canPerformStockActions
        {...callbacks}
      />,
    );

    expect(screen.getByText("Ada Admin")).toBeInTheDocument();
    expect(screen.getByText("Planifiée")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    fireEvent.click(screen.getByRole("button", { name: "Sortir du stock" }));
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(callbacks.onEdit).toHaveBeenCalledWith(row);
    expect(callbacks.onStockOut).toHaveBeenCalledWith(row);
  });

  it("offers confirmation only for exited distributions", () => {
    const onConfirm = vi.fn();
    const row = {
      id_distribution: "dist-1",
      id_ben_file: "ben-1",
      status: "Exited" as const,
      distribution_date: null,
      created_at: "2026-01-01",
    };
    render(
      <DistributionTable
        rows={[row]}
        beneficiaryNames={new Map()}
        loading={false}
        canPerformStockActions
        onDetail={vi.fn()}
        onEdit={vi.fn()}
        onStockOut={vi.fn()}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Confirmer" }));
    expect(onConfirm).toHaveBeenCalledWith(row);
  });

  it("hides stock actions for collection-only users", () => {
    render(
      <DistributionTable
        rows={[
          {
            id_distribution: "dist-1",
            id_ben_file: "ben-1",
            status: "Planned",
            distribution_date: null,
            created_at: "2026-01-01",
          },
        ]}
        beneficiaryNames={new Map()}
        loading={false}
        canPerformStockActions={false}
        onDetail={vi.fn()}
        onEdit={vi.fn()}
        onStockOut={vi.fn()}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Sortir du stock" }),
    ).not.toBeInTheDocument();
  });
});

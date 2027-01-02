import { fireEvent, render, screen } from "@testing-library/react";
import CollectTable from "@/features/collects/components/collect-table";
import i18n from "@/i18n/config";

const plannedCollect = {
  id_collect: "collect-1",
  place: "12 rue du Test",
  planned_at: "2026-01-10T10:00:00Z",
  status: "Planned",
  id_user: "user-1",
  canConfirm: true,
};

describe("CollectTable", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("shows edit and confirm actions for a planned collect", () => {
    const callbacks = {
      onConfirm: vi.fn(),
      onEdit: vi.fn(),
    };
    render(
      <CollectTable
        rows={[plannedCollect]}
        loading={false}
        {...callbacks}
      />,
    );

    expect(screen.getByText("12 rue du Test")).toBeInTheDocument();
    expect(screen.getByText("Planifiée")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmer la collecte" }),
    );

    expect(callbacks.onEdit).toHaveBeenCalledWith(plannedCollect);
    expect(callbacks.onConfirm).toHaveBeenCalledWith("collect-1");
  });

  it("hides confirmation when the row is not confirmable", () => {
    render(
      <CollectTable
        rows={[{ ...plannedCollect, canConfirm: false }]}
        loading={false}
        onConfirm={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Modifier" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Confirmer la collecte" }),
    ).not.toBeInTheDocument();
  });

  it("hides edit and confirmation actions for a completed collect", () => {
    render(
      <CollectTable
        rows={[{ ...plannedCollect, status: "Received", canConfirm: false }]}
        loading={false}
        onConfirm={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: "Modifier" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Confirmer la collecte" }),
    ).not.toBeInTheDocument();
  });
});

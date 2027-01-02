import { fireEvent, render, screen } from "@testing-library/react";
import UserTable from "@/features/users/components/user-table";
import i18n from "@/i18n/config";

const user = {
  id_user: "user-1",
  firstname: "Ada",
  lastname: "Admin",
  nickname: null,
  email: "ada@example.com",
  tel: "0612345678",
  image_url: null,
  active: true,
  created_at: "2026-01-01T00:00:00Z",
  canToggleActivation: true,
};

describe("UserTable", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("renders a user and invokes detail and deactivation actions", () => {
    const onDetail = vi.fn();
    const onToggleActivation = vi.fn();
    render(
      <UserTable
        rows={[user]}
        loading={false}
        onDetail={onDetail}
        onToggleActivation={onToggleActivation}
      />,
    );

    expect(screen.getByText("Ada Admin")).toBeInTheDocument();
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Détail" }));
    fireEvent.click(screen.getByRole("button", { name: "Désactiver" }));

    expect(onDetail).toHaveBeenCalledWith("user-1");
    expect(onToggleActivation).toHaveBeenCalledWith("user-1", false);
  });

  it("offers activation for an inactive account", () => {
    render(
      <UserTable
        rows={[{ ...user, active: false }]}
        loading={false}
        onDetail={vi.fn()}
        onToggleActivation={vi.fn()}
      />,
    );

    expect(screen.getByText("Inactif")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Activer" })).toBeEnabled();
  });
});

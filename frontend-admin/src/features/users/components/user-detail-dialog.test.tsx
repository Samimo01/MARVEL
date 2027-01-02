import { fireEvent, render, screen } from "@testing-library/react";
import UserDetailDialog from "@/features/users/components/user-detail-dialog";
import type { UserDetail } from "@/features/users/types";
import i18n from "@/i18n/config";

const user: UserDetail = {
  id_user: "user-1",
  firstname: "Ada",
  lastname: "Admin",
  nickname: null,
  email: "ada@example.com",
  tel: "0612345678",
  image_url: null,
  active: true,
  created_at: "2026-01-01T00:00:00Z",
  is_email_enable: true,
  locked_until: null,
  updated_at: "2026-01-02T00:00:00Z",
  role_assignments: [],
  campaigns: [{}],
  mission_sign_ins: [],
  financial_donations: [{}],
  natural_donations: [],
  collections: [],
  treasury_operations: [],
};

describe("UserDetailDialog", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("shows loading and error states", () => {
    const { rerender } = render(
      <UserDetailDialog
        open
        onOpenChange={vi.fn()}
        user={null}
        loading
        error=""
        roles={[]}
        activeRoles={[]}
        actionLoading={false}
        onRoleUpdate={vi.fn()}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Chargement");

    rerender(
      <UserDetailDialog
        open
        onOpenChange={vi.fn()}
        user={null}
        loading={false}
        error="Impossible de charger le compte."
        roles={[]}
        activeRoles={[]}
        actionLoading={false}
        onRoleUpdate={vi.fn()}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Impossible de charger le compte.",
    );
  });

  it("shows current roles and related activity", () => {
    render(
      <UserDetailDialog
        open
        onOpenChange={vi.fn()}
        user={user}
        loading={false}
        error=""
        roles={["Volunteer", "Administrator"]}
        activeRoles={["Administrator"]}
        actionLoading={false}
        onRoleUpdate={vi.fn()}
      />,
    );

    expect(screen.getByText("Ada Admin")).toBeInTheDocument();
    expect(screen.getByText("Attribué")).toBeInTheDocument();
    expect(screen.getByText("Non attribué")).toBeInTheDocument();
    expect(screen.getByText("Campagnes : 1")).toBeInTheDocument();
    expect(screen.getByText("Dons financiers : 1")).toBeInTheDocument();
  });

  it.each([
    ["fr", "Bénéficiaire"],
    ["en", "Beneficiary"],
    ["ar", "مستفيد"],
  ])("translates the Beneficiary role in %s", async (locale, expectedName) => {
    await i18n.changeLanguage(locale);
    render(
      <UserDetailDialog
        open
        onOpenChange={vi.fn()}
        user={user}
        loading={false}
        error=""
        roles={["Beneficiary"]}
        activeRoles={["Beneficiary"]}
        actionLoading={false}
        onRoleUpdate={vi.fn()}
      />,
    );

    expect(screen.getByText(expectedName)).toBeInTheDocument();
  });

  it("allows multiple active roles to be independently revoked or assigned", () => {
    const onRoleUpdate = vi.fn();
    render(
      <UserDetailDialog
        open
        onOpenChange={vi.fn()}
        user={user}
        loading={false}
        error=""
        roles={["Collection_Manager", "Stock_Manager"]}
        activeRoles={["Collection_Manager", "Stock_Manager"]}
        actionLoading={false}
        onRoleUpdate={onRoleUpdate}
      />,
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Révoquer" })[0]);
    expect(onRoleUpdate).toHaveBeenCalledWith("Collection_Manager", "revoked");
  });
});

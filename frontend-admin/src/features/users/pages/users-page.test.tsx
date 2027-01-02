import { fireEvent, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import UsersPage from "@/features/users/pages/users-page";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  useUserRoles: vi.fn(),
}));

vi.mock("@/features/users/hooks/use-user-roles", () => ({
  useUserRoles: mocks.useUserRoles,
}));

const user = {
  id_user: "user-1",
  firstname: "Ada",
  lastname: "Admin",
  nickname: null,
  email: "ada@example.com",
  tel: null,
  image_url: null,
  active: true,
  created_at: "2026-01-01T00:00:00Z",
};

const detail = {
  ...user,
  is_email_enable: true,
  locked_until: null,
  updated_at: "2026-01-02T00:00:00Z",
  role_assignments: [],
  campaigns: [],
  mission_sign_ins: [],
  financial_donations: [],
  natural_donations: [],
  collections: [],
  treasury_operations: [],
};

describe("UsersPage", () => {
  const actions = {
    setSearch: vi.fn(),
    setActiveFilter: vi.fn(),
    setOffset: vi.fn(),
    reloadUsers: vi.fn(),
    searchUserRoles: vi.fn(),
    setActivation: vi.fn(),
    getDetail: vi.fn(),
    update: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    mocks.useUserRoles.mockReturnValue({
      users: [user],
      roles: ["Administrator", "Volunteer"],
      activeRoles: ["Administrator"],
      loading: false,
      error: "",
      search: "",
      activeFilter: "all",
      offset: 0,
      pageSize: 20,
      ...actions,
    });
    actions.getDetail.mockResolvedValue(detail);
    actions.searchUserRoles.mockResolvedValue(undefined);
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  function renderPage() {
    return render(
      <MemoryRouter>
        <UsersPage />
      </MemoryRouter>,
    );
  }

  it("updates search and active filters and resets pagination", () => {
    renderPage();

    fireEvent.change(
      screen.getByPlaceholderText("Rechercher par nom ou adresse e-mail"),
      { target: { value: "Ada" } },
    );
    fireEvent.change(screen.getByRole("combobox", { name: "Filtrer par état" }), {
      target: { value: "inactive" },
    });

    expect(actions.setSearch).toHaveBeenCalledWith("Ada");
    expect(actions.setActiveFilter).toHaveBeenCalledWith("inactive");
    expect(actions.setOffset).toHaveBeenCalledWith(0);
  });

  it.each([
    ["fr", "Utilisateurs", "Rechercher par nom ou adresse e-mail"],
    ["en", "Users", "Search by name or email address"],
    ["ar", "المستخدمون", "البحث بالاسم أو البريد الإلكتروني"],
  ])("translates the users page in %s", async (locale, title, searchPlaceholder) => {
    await i18n.changeLanguage(locale);
    renderPage();

    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.getByPlaceholderText(searchPlaceholder)).toBeInTheDocument();
  });

  it("requires confirmation to deactivate and displays the result", async () => {
    actions.setActivation.mockResolvedValue(undefined);
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Désactiver" }));

    expect(window.confirm).toHaveBeenCalledWith(
      "Désactiver ce compte ? Ses sessions actives seront invalidées.",
    );
    expect(actions.setActivation).toHaveBeenCalledWith("user-1", false);
    expect(await screen.findByRole("status")).toHaveTextContent("Compte désactivé.");
  });

  it("opens user detail and lets the user assign a role", async () => {
    actions.update.mockResolvedValue(undefined);
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Détail" }));
    expect(await screen.findByText("Bénévole")).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Attribuer" }));

    expect(actions.searchUserRoles).toHaveBeenCalledWith("user-1");
    expect(actions.update).toHaveBeenCalledWith("Volunteer", "assigned");
    await vi.waitFor(() => expect(actions.getDetail).toHaveBeenCalledTimes(2));
  });

  it("shows account loading errors with a retry action", () => {
    mocks.useUserRoles.mockReturnValue({
      ...mocks.useUserRoles(),
      error: "Service indisponible.",
    });
    renderPage();

    expect(screen.getByRole("alert")).toHaveTextContent("Service indisponible.");
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(actions.reloadUsers).toHaveBeenCalledTimes(1);
  });
});

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { SessionProvider, type UserSession } from "@/app/auth/session-context";
import { renderWithToast as render } from "@/test/render-with-toast";
import PersonalInformationSection from "./index";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  updateCurrentProfile: vi.fn(),
}));

vi.mock("@/features/profile/api", () => ({
  updateCurrentProfile: mocks.updateCurrentProfile,
}));

vi.mock("./edit-dialog", () => ({
  default: ({
    isOpen,
    onSave,
  }: {
    isOpen: boolean;
    onSave: (data: {
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
    }) => void;
  }) =>
    isOpen ? (
      <button
        type="button"
        onClick={() =>
          onSave({
            firstName: "Grace",
            lastName: "Hopper",
            email: "grace@example.com",
            phone: "0612345678",
          })
        }
      >
        Confirmer les modifications
      </button>
    ) : null,
}));

const session: UserSession = {
  id_user: "user-id",
  user: {
    id_user: "user-id",
    firstname: "Ada",
    lastname: "Admin",
    email: "ada@example.com",
    tel: "0550000000",
    active: true,
    created_at: "2026-01-01T00:00:00Z",
  },
  roles: ["Administrator"],
};

function renderSection(onSessionChange = vi.fn()) {
  return render(
    <SessionProvider session={session} onSessionChange={onSessionChange}>
      <PersonalInformationSection />
    </SessionProvider>,
  );
}

describe("PersonalInformationSection", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
  });

  it("renders current session information", () => {
    renderSection();

    expect(screen.getByText("Ada Admin")).toBeInTheDocument();
    expect(screen.getByText("Administrateur")).toBeInTheDocument();
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    expect(screen.getByText("0550000000")).toBeInTheDocument();
  });

  it.each([
    ["fr", "Administrateur"],
    ["en", "Administrator"],
    ["ar", "مسؤول"],
  ])("translates assigned profile roles in %s", async (locale, roleName) => {
    await i18n.changeLanguage(locale);
    renderSection();

    expect(screen.getByText(roleName)).toBeInTheDocument();
  });

  it("updates the profile and session", async () => {
    const onSessionChange = vi.fn();
    mocks.updateCurrentProfile.mockResolvedValue({
      id_user: "user-id",
      firstname: "Grace",
      lastname: "Hopper",
      nickname: null,
      email: "grace@example.com",
      tel: "0612345678",
      image_url: null,
      active: true,
      created_at: "2026-01-01T00:00:00Z",
    });
    renderSection(onSessionChange);

    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmer les modifications" }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("status"),
      ).toHaveTextContent("Informations personnelles mises à jour."),
    );
    expect(onSessionChange).toHaveBeenCalledWith(
      expect.objectContaining({
        user: expect.objectContaining({
          firstname: "Grace",
          lastname: "Hopper",
          email: "grace@example.com",
          tel: "0612345678",
        }),
      }),
    );
  });

  it("shows an API error", async () => {
    mocks.updateCurrentProfile.mockRejectedValue(
      new Error("Impossible de mettre à jour le profil."),
    );
    renderSection();

    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmer les modifications" }),
    );

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent("Impossible de mettre à jour le profil.");
  });
});

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import BackofficeGuard from "@/app/auth/backoffice-guard";
import { ROLE } from "@/app/auth/permissions";
import { ApiError } from "@/app/api-client";

const mocks = vi.hoisted(() => ({
  getCurrentSession: vi.fn(),
}));

vi.mock("@/features/auth/api", () => ({
  getCurrentSession: mocks.getCurrentSession,
}));

function session(roles: string[]) {
  return {
    id_user: "user-id",
    user: {
      id_user: "user-id",
      firstname: "Ada",
      lastname: "Admin",
      email: "ada@example.com",
      active: true,
      created_at: "2026-01-01T00:00:00Z",
    },
    roles,
  };
}

describe("BackofficeGuard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows a loading status while the session is checked", () => {
    mocks.getCurrentSession.mockReturnValue(new Promise(() => undefined));

    render(
      <BackofficeGuard>
        <p>Contenu protégé</p>
      </BackofficeGuard>,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Vérification des accès au back-office",
    );
  });

  it("renders children when the session has a management role", async () => {
    mocks.getCurrentSession.mockResolvedValue(
      session([ROLE.volunteer, ROLE.stock]),
    );

    render(
      <BackofficeGuard>
        <p>Contenu protégé</p>
      </BackofficeGuard>,
    );

    expect(
      await screen.findByText("Contenu protégé"),
    ).toBeInTheDocument();
  });

  it("shows a server error and retries the session check", async () => {
    mocks.getCurrentSession
      .mockRejectedValueOnce(new ApiError(503, "Service indisponible"))
      .mockResolvedValueOnce(session([ROLE.administrator]));

    render(
      <BackofficeGuard>
        <p>Contenu protégé</p>
      </BackofficeGuard>,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Service indisponible",
    );
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));

    await waitFor(() =>
      expect(screen.getByText("Contenu protégé")).toBeInTheDocument(),
    );
    expect(mocks.getCurrentSession).toHaveBeenCalledTimes(2);
  });

  it("shows a retryable network error", async () => {
    mocks.getCurrentSession.mockRejectedValue(
      new Error("Impossible de joindre le serveur."),
    );

    render(
      <BackofficeGuard>
        <p>Contenu protégé</p>
      </BackofficeGuard>,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Impossible de joindre le serveur.",
    );
    expect(
      screen.getByRole("button", { name: "Réessayer" }),
    ).toBeInTheDocument();
  });
});

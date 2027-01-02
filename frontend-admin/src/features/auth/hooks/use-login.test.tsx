import { act, renderHook, waitFor } from "@testing-library/react";
import { ApiError } from "@/app/api-client";
import { ROLE } from "@/app/auth/permissions";
import { useLogin } from "@/features/auth/hooks/use-login";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  getCurrentSession: vi.fn(),
  logout: vi.fn(),
}));

vi.mock("@/features/auth/api", () => ({
  login: mocks.login,
  getCurrentSession: mocks.getCurrentSession,
  logout: mocks.logout,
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

describe("useLogin", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
  });

  it("accepts a session containing an authorized role", async () => {
    mocks.login.mockResolvedValue({ message: "Connexion réussie." });
    mocks.getCurrentSession.mockResolvedValue(
      session([ROLE.volunteer, ROLE.administrator]),
    );
    const { result } = renderHook(() => useLogin());

    await act(async () => {
      await expect(
        result.current.signIn({
          email: "admin@example.com",
          password: "secret",
          rememberMe: false,
        }),
      ).resolves.toBe(true);
    });

    expect(mocks.logout).not.toHaveBeenCalled();
  });

  it("logs out and rejects a valid account without a management role", async () => {
    mocks.login.mockResolvedValue({ message: "Connexion réussie." });
    mocks.getCurrentSession.mockResolvedValue(session([ROLE.volunteer]));
    mocks.logout.mockResolvedValue({ message: "Déconnexion réussie." });
    const { result } = renderHook(() => useLogin());

    await act(async () => {
      await expect(
        result.current.signIn({
          email: "volunteer@example.com",
          password: "secret",
          rememberMe: false,
        }),
      ).resolves.toBe(false);
    });

    expect(mocks.logout).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(result.current.error).toContain(
        "aucun rôle autorisé à accéder au back-office",
      ),
    );
  });

  it("maps 401 credentials errors", async () => {
    mocks.login.mockRejectedValue(new ApiError(401, "Unauthorized"));
    const { result } = renderHook(() => useLogin());

    await act(async () => {
      await expect(
        result.current.signIn({
          email: "admin@example.com",
          password: "bad",
          rememberMe: false,
        }),
      ).resolves.toBe(false);
    });

    expect(result.current.error).toBe(
      "Adresse e-mail ou mot de passe incorrect.",
    );
  });

  it("maps 422 validation errors", async () => {
    mocks.login.mockRejectedValue(new ApiError(422, "Validation"));
    const { result } = renderHook(() => useLogin());

    await act(async () => {
      await expect(
        result.current.signIn({
          email: "invalid",
          password: "",
          rememberMe: false,
        }),
      ).resolves.toBe(false);
    });

    expect(result.current.error).toContain("adresse e-mail valide");
  });
});

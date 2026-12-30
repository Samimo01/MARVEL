import { getCurrentSession, login, logout } from "@/features/auth/api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("auth api", () => {
  it("normalizes the email and sends login credentials", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json" }),
        json: async () => ({ message: "Connexion réussie." }),
      }),
    );
    const fetchMock = vi.mocked(fetch);

    await login({
      email: "  Admin@Example.COM ",
      password: "secret",
      rememberMe: true,
    });

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/auth/login");
    expect(init.credentials).toBe("include");
    expect(init.method).toBe("POST");
    expect(typeof init.body).toBe("string");
    expect(JSON.parse(init.body as string)).toEqual({
      email: "admin@example.com",
      password: "secret",
      remember_me: true,
    });
  });

  it("retrieves the authenticated session and forwards the abort signal", async () => {
    const session = {
      id_user: "user-id",
      user: {
        id_user: "user-id",
        firstname: "Ada",
        lastname: "Admin",
        email: "ada@example.com",
        active: true,
        created_at: "2026-01-01T00:00:00Z",
      },
      roles: ["Administrator"],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json" }),
        json: async () => session,
      }),
    );
    const fetchMock = vi.mocked(fetch);
    const controller = new AbortController();

    await expect(getCurrentSession(controller.signal)).resolves.toEqual(
      session,
    );

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/users/me");
    expect(init.signal).toBe(controller.signal);
  });

  it("logs out with an authenticated POST", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json" }),
        json: async () => ({ message: "Déconnexion réussie." }),
      }),
    );
    const fetchMock = vi.mocked(fetch);

    await logout();

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/auth/logout");
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("include");
  });
});

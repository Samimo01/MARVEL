import { ApiError, apiRequest } from "@/app/api-client";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("api-client", () => {
  it("uses the API prefix, credentials and query parameters", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      json: async () => [{ id: 1 }],
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      apiRequest("/stock", {
        query: { active: true, page: 2, search: "" },
      }),
    ).resolves.toEqual([{ id: 1 }]);

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/stock");
    expect(url.searchParams.get("active")).toBe("true");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.has("search")).toBe(false);
    expect(init.credentials).toBe("include");
  });

  it("serializes JSON bodies and returns 204 responses", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 204,
        headers: new Headers(),
      });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      apiRequest("/missions/mission-id", {
        method: "PATCH",
        body: { title: "Distribution" },
      }),
    ).resolves.toBeUndefined();

    const [, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(init.method).toBe("PATCH");
    expect(new Headers(init.headers).get("Content-Type")).toBe(
      "application/json",
    );
    expect(typeof init.body).toBe("string");
    expect(JSON.parse(init.body as string)).toEqual({ title: "Distribution" });
  });

  it("normalizes HTTP errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        text: async () => '{"detail":"Accès refusé."}',
      }),
    );

    await expect(apiRequest("/users")).rejects.toMatchObject({
      name: "ApiError",
      status: 403,
      message: "Accès refusé.",
      detail: { detail: "Accès refusé." },
    });
  });

  it("refreshes an authenticated session once after a 401", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => '{"detail":"Session expirée."}',
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => "",
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json" }),
        json: async () => ({ id_user: "user-id" }),
      });
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiRequest("/users/me")).resolves.toEqual({
      id_user: "user-id",
    });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe(
      "/api/v1/auth/refresh",
    );
    expect(fetchMock.mock.calls[1][1]).toMatchObject({
      method: "POST",
      credentials: "include",
    });
  });

  it("does not refresh login or refresh requests", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        text: async () => '{"detail":"Connexion refusée."}',
      }),
    );

    await expect(
      apiRequest("/auth/login", { method: "POST", body: {} }),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("returns network errors without fabricating an HTTP response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Offline")));

    await expect(apiRequest("/dashboard")).rejects.toThrow("Offline");
  });
});

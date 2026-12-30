import {
  changeCurrentPassword,
  updateCurrentProfile,
} from "@/features/profile/api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("profile api", () => {
  it("updates current profile fields with PATCH JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json" }),
        json: async () => ({
          id_user: "user-id",
          firstname: "Ada",
          lastname: "Admin",
          nickname: null,
          email: "ada@example.com",
          tel: "0612345678",
          image_url: null,
          active: true,
          created_at: "2026-01-01T00:00:00Z",
        }),
      }),
    );
    const fetchMock = vi.mocked(fetch);

    await updateCurrentProfile({
      firstname: "Ada",
      lastname: "Admin",
      email: "ada@example.com",
      tel: "0612345678",
    });

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/users/me");
    expect(init.method).toBe("PATCH");
    expect(init.credentials).toBe("include");
    expect(typeof init.body).toBe("string");
    expect(JSON.parse(init.body as string)).toEqual({
      firstname: "Ada",
      lastname: "Admin",
      email: "ada@example.com",
      tel: "0612345678",
    });
  });

  it("changes the password with all required fields", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/json" }),
        json: async () => ({ message: "Mot de passe modifié." }),
      }),
    );
    const fetchMock = vi.mocked(fetch);

    await changeCurrentPassword({
      current_password: "Old-password-1",
      new_password: "New-password-2",
      confirm_new_password: "New-password-2",
    });

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/users/me/password");
    expect(init.method).toBe("PATCH");
    expect(typeof init.body).toBe("string");
    expect(JSON.parse(init.body as string)).toEqual({
      current_password: "Old-password-1",
      new_password: "New-password-2",
      confirm_new_password: "New-password-2",
    });
  });
});

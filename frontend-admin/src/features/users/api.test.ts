import {
  getUserDetail,
  listRoles,
  listUserRoleAssignments,
  listUsers,
  setUserRole,
  updateUserActivation,
} from "@/features/users/api";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubJson(value: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      json: async () => value,
      text: async () => JSON.stringify(value),
    }),
  );
  return vi.mocked(fetch);
}

describe("users api", () => {
  it("lists users with search, active state and paging", async () => {
    stubJson([]);
    const fetchMock = vi.mocked(fetch);

    await listUsers({ search: "Ada", active: false, limit: 20, offset: 40 });

    const [url] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/users");
    expect(url.searchParams.get("search")).toBe("Ada");
    expect(url.searchParams.get("active")).toBe("false");
    expect(url.searchParams.get("limit")).toBe("20");
    expect(url.searchParams.get("offset")).toBe("40");
  });

  it("loads user detail and available roles", async () => {
    const detail = { id_user: "user-1", firstname: "Ada", lastname: "Admin" };
    stubJson(detail);
    await expect(getUserDetail("user-1")).resolves.toEqual(detail);

    stubJson(["Volunteer", "Administrator"]);
    await expect(listRoles()).resolves.toEqual(["Volunteer", "Administrator"]);
  });

  it("loads role assignments for a user", async () => {
    const assignments = [{
      id_role_assignment: "assignment-1",
      id_user: "user-1",
      id_role: "role-1",
      role_name: "Administrator",
      assignment_type: "assigned" as const,
      created_at: "2026-01-01",
    }];
    stubJson(assignments);

    await expect(listUserRoleAssignments("user-1")).resolves.toEqual(assignments);
    expect((vi.mocked(fetch).mock.calls[0][0] as URL).pathname).toBe(
      "/api/v1/admin/users/user-1/roles",
    );
  });

  it("activates or deactivates an account with PATCH", async () => {
    const fetchMock = stubJson({ id_user: "user-1", active: false });

    await updateUserActivation("user-1", false);

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe(
      "/api/v1/users/user-1/activation",
    );
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PATCH" });
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({
      active: false,
    });
  });

  it("assigns or revokes roles through the role endpoint", async () => {
    const assignment = {
      id_role_assignment: "assignment-1",
      id_user: "user-1",
      id_role: "role-1",
      role_name: "Stock_Manager",
      assignment_type: "revoked",
      created_at: "2026-01-01",
    };
    const fetchMock = stubJson(assignment);

    await setUserRole("user-1", "Stock_Manager", "revoked");

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe(
      "/api/v1/admin/users/user-1/roles/Stock_Manager",
    );
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST" });
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({
      assignment_type: "revoked",
    });
  });
});

import { act, renderHook, waitFor } from "@testing-library/react";
import { useUserRoles } from "@/features/users/hooks/use-user-roles";

const mocks = vi.hoisted(() => ({
  getUserDetail: vi.fn(),
  listRoles: vi.fn(),
  listUsers: vi.fn(),
  listUserRoleAssignments: vi.fn(),
  setUserRole: vi.fn(),
  updateUserActivation: vi.fn(),
}));

vi.mock("@/features/users/api", () => ({
  getUserDetail: mocks.getUserDetail,
  listRoles: mocks.listRoles,
  listUsers: mocks.listUsers,
  listUserRoleAssignments: mocks.listUserRoleAssignments,
  setUserRole: mocks.setUserRole,
  updateUserActivation: mocks.updateUserActivation,
}));

function assignment(
  roleName: string,
  assignmentType: "assigned" | "revoked",
  createdAt: string,
) {
  return {
    id_role_assignment: `${roleName}-${createdAt}`,
    id_user: "user-1",
    id_role: roleName,
    role_name: roleName,
    assignment_type: assignmentType,
    created_at: createdAt,
  };
}

describe("useUserRoles", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listUsers.mockResolvedValue([]);
    mocks.listRoles.mockResolvedValue(["Volunteer", "Administrator"]);
  });

  it("loads users and roles", async () => {
    const { result } = renderHook(() => useUserRoles());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.roles).toEqual(["Volunteer", "Administrator"]);
    expect(mocks.listUsers).toHaveBeenCalledWith({
      search: "",
      active: undefined,
      limit: 20,
      offset: 0,
    });
  });

  it("uses the most recent assignment and preserves multiple active roles", async () => {
    mocks.listUserRoleAssignments.mockResolvedValue([
      assignment("Volunteer", "assigned", "2026-01-01T00:00:00Z"),
      assignment("Volunteer", "revoked", "2026-02-01T00:00:00Z"),
      assignment("Collection_Manager", "assigned", "2026-01-03T00:00:00Z"),
      assignment("Administrator", "assigned", "2026-01-04T00:00:00Z"),
    ]);
    const { result } = renderHook(() => useUserRoles());

    await act(async () => {
      await result.current.searchUserRoles("user-1");
    });

    expect(result.current.activeRoles).toEqual([
      "Collection_Manager",
      "Administrator",
    ]);
  });

  it("sends the requested role change and reloads assignments", async () => {
    mocks.listUserRoleAssignments.mockResolvedValue([]);
    mocks.setUserRole.mockResolvedValue({});
    const { result } = renderHook(() => useUserRoles());

    await act(async () => {
      await result.current.searchUserRoles("user-1");
    });
    await act(async () => {
      await result.current.update("Treasurer", "assigned");
    });

    expect(mocks.setUserRole).toHaveBeenCalledWith(
      "user-1",
      "Treasurer",
      "assigned",
    );
    expect(mocks.listUserRoleAssignments).toHaveBeenCalledTimes(2);
  });

  it("reloads users after changing activation", async () => {
    mocks.updateUserActivation.mockResolvedValue({ active: false });
    const { result } = renderHook(() => useUserRoles());
    await waitFor(() => expect(mocks.listUsers).toHaveBeenCalledTimes(1));

    await act(async () => {
      await result.current.setActivation("user-1", false);
    });

    expect(mocks.updateUserActivation).toHaveBeenCalledWith("user-1", false);
    expect(mocks.listUsers).toHaveBeenCalledTimes(2);
  });
});

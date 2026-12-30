import { act, renderHook } from "@testing-library/react";
import { ROLE } from "@/app/auth/permissions";
import { useMissions } from "@/features/missions/hooks/use-missions";

const mocks = vi.hoisted(() => ({
  reload: vi.fn(),
  useAsyncResource: vi.fn(),
  useSession: vi.fn(),
  publishMission: vi.fn(),
  cancelMission: vi.fn(),
  completeMission: vi.fn(),
  setMissionSignInValidation: vi.fn(),
  listMissionSignIns: vi.fn(),
}));

vi.mock("@/hooks/use-async-resource", () => ({
  useAsyncResource: mocks.useAsyncResource,
}));
vi.mock("@/app/auth/session-context", () => ({
  useSession: mocks.useSession,
}));
vi.mock("@/features/missions/api", () => ({
  listMissions: vi.fn(),
  publishMission: mocks.publishMission,
  cancelMission: mocks.cancelMission,
  completeMission: mocks.completeMission,
  setMissionSignInValidation: mocks.setMissionSignInValidation,
  listMissionSignIns: mocks.listMissionSignIns,
  createMission: vi.fn(),
  updateMission: vi.fn(),
  deleteMission: vi.fn(),
  getMission: vi.fn(),
}));

describe("useMissions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAsyncResource.mockReturnValue({
      data: [
        { id_mission: "draft", title: "Brouillon", status: "Draft", required_skills: [] },
        { id_mission: "published", title: "Publiée", status: "Published", required_skills: [] },
        { id_mission: "done", title: "Terminée", status: "Completed", required_skills: [] },
      ],
      loading: false,
      error: "",
      reload: mocks.reload,
    });
  });

  it("allows collection managers to manage mission states", () => {
    mocks.useSession.mockReturnValue({ roles: [ROLE.collection] });
    const { result } = renderHook(() => useMissions());

    expect(result.current.rows[0]).toMatchObject({
      canManage: true,
      canPublish: true,
      canDelete: true,
    });
    expect(result.current.rows[1]).toMatchObject({
      canComplete: true,
      canCancel: true,
    });
  });

  it("hides management actions for roles outside collection/admin", () => {
    mocks.useSession.mockReturnValue({ roles: [ROLE.volunteer] });
    const { result } = renderHook(() => useMissions());

    expect(result.current.rows.every((row) => !row.canManage)).toBe(true);
  });

  it("reloads after publishing a mission", async () => {
    mocks.useSession.mockReturnValue({ roles: [ROLE.administrator] });
    mocks.publishMission.mockResolvedValue({});
    const { result } = renderHook(() => useMissions());

    await act(async () => {
      await result.current.publish("draft");
    });
    expect(mocks.reload).toHaveBeenCalledTimes(1);
  });

  it("updates sign-in validation and reloads the registrations", async () => {
    mocks.useSession.mockReturnValue({ roles: [ROLE.administrator] });
    mocks.setMissionSignInValidation.mockResolvedValue({});
    mocks.listMissionSignIns.mockResolvedValue([
      { id_user: "user-1", id_mission: "published", is_validated: true },
    ]);
    const { result } = renderHook(() => useMissions());

    await act(async () => {
      await expect(
        result.current.setSignInValidation("published", "user-1", true),
      ).resolves.toHaveLength(1);
    });
    expect(mocks.reload).toHaveBeenCalledTimes(1);
  });
});

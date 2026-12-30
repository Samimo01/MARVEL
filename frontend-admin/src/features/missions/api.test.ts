import {
  cancelMission,
  completeMission,
  createMission,
  deleteMission,
  getMission,
  listMissionSignIns,
  listMissions,
  publishMission,
  setMissionSignInValidation,
  updateMission,
} from "@/features/missions/api";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubJson(value: unknown, status = 200) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: status >= 200 && status < 300,
      status,
      headers: new Headers({ "content-type": "application/json" }),
      json: async () => value,
      text: async () => JSON.stringify(value),
    }),
  );
  return vi.mocked(fetch);
}

describe("missions api", () => {
  it("lists missions and one mission detail", async () => {
    const missions = [{ id_mission: "mission-1", title: "Distribution", required_skills: [], status: "Draft" }];
    const fetchMock = stubJson(missions);

    await expect(listMissions()).resolves.toEqual(missions);
    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/missions");

    vi.clearAllMocks();
    stubJson(missions[0]);
    await expect(getMission("mission-1")).resolves.toEqual(missions[0]);
  });

  it("creates and updates missions with payloads", async () => {
    const mission = { id_mission: "mission-1", title: "Distribution", required_skills: ["Logistique"], status: "Draft" };
    const fetchMock = stubJson(mission);

    await createMission({
      title: "Distribution",
      seat_number: 12,
      required_skills: ["Logistique"],
    });
    await updateMission("mission-1", { title: "Distribution générale" });

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/missions");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST" });
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({
      title: "Distribution",
      seat_number: 12,
      required_skills: ["Logistique"],
    });
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe("/api/v1/missions/mission-1");
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "PUT" });
  });

  it("uses publish, complete, cancel and delete transitions", async () => {
    const mission = { id_mission: "mission-1", title: "Distribution", required_skills: [], status: "Published" };
    const fetchMock = stubJson(mission);

    await publishMission("mission-1");
    await completeMission("mission-1");
    await cancelMission("mission-1");

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/missions/mission-1/publish");
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe("/api/v1/missions/mission-1/complete");
    expect((fetchMock.mock.calls[2][0] as URL).pathname).toBe("/api/v1/missions/mission-1/cancel");

    stubJson(undefined, 204);
    await deleteMission("mission-1");
  });

  it("lists sign-ins and validates or rejects a volunteer", async () => {
    const signIns = [{
      id_user: "user-1",
      id_mission: "mission-1",
      application_date: "2026-01-01",
      is_validated: false,
      is_canceled: false,
      canceled_at: null,
      validated_at: null,
    }];
    let fetchMock = stubJson(signIns);

    await expect(listMissionSignIns("mission-1")).resolves.toEqual(signIns);
    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/missions/mission-1/sign-ins");

    vi.clearAllMocks();
    fetchMock = stubJson({ ...signIns[0], is_validated: true });
    await setMissionSignInValidation("mission-1", "user-1", true);

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe(
      "/api/v1/missions/mission-1/sign-ins/user-1/validation",
    );
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PATCH" });
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({
      is_validated: true,
    });
  });
});

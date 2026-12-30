import { act, renderHook, waitFor } from "@testing-library/react";
import { ROLE } from "@/app/auth/permissions";
import { useCollects } from "@/features/collects/hooks/use-collects";

const mocks = vi.hoisted(() => ({
  useSession: vi.fn(),
  listCollects: vi.fn(),
  confirmCollect: vi.fn(),
  updateCollect: vi.fn(),
}));

vi.mock("@/app/auth/session-context", () => ({
  useSession: mocks.useSession,
}));
vi.mock("@/features/collects/api", () => ({
  listCollects: mocks.listCollects,
  confirmCollect: mocks.confirmCollect,
  updateCollect: mocks.updateCollect,
}));

const collects = [
  {
    id_collect: "planned-1",
    place: "12 rue du Test",
    planned_at: "2026-01-10T10:00:00Z",
    status: "Planned",
    id_user: "user-1",
  },
  {
    id_collect: "received-1",
    place: "Place Centrale",
    planned_at: "2026-01-11T10:00:00Z",
    status: "Received",
    id_user: "user-2",
  },
];

describe("useCollects", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useSession.mockReturnValue({ roles: [ROLE.stock] });
    mocks.listCollects.mockResolvedValue(collects);
  });

  it("allows stock managers to confirm planned collects only", async () => {
    const { result } = renderHook(() => useCollects());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.rows.map((row) => row.canConfirm)).toEqual([
      true,
      false,
    ]);
  });

  it("allows administrators who also have another role to confirm collects", async () => {
    mocks.useSession.mockReturnValue({
      roles: [ROLE.volunteer, ROLE.administrator],
    });
    const { result } = renderHook(() => useCollects());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.rows[0].canConfirm).toBe(true);
  });

  it("does not allow unrelated roles to confirm collects", async () => {
    mocks.useSession.mockReturnValue({ roles: [ROLE.volunteer] });
    const { result } = renderHook(() => useCollects());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.rows.every((row) => !row.canConfirm)).toBe(true);
  });

  it("reloads after confirming and updating a collect", async () => {
    mocks.confirmCollect.mockResolvedValue({});
    mocks.updateCollect.mockResolvedValue({});
    const { result } = renderHook(() => useCollects());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.confirm("planned-1");
    });
    const payload = {
      planned_at: "2026-01-12T10:00:00.000Z",
      place: "Nouvelle adresse",
    };
    await act(async () => {
      await result.current.updateCollect("planned-1", payload);
    });

    expect(mocks.confirmCollect).toHaveBeenCalledWith("planned-1");
    expect(mocks.updateCollect).toHaveBeenCalledWith("planned-1", payload);
    expect(mocks.listCollects).toHaveBeenCalledTimes(3);
  });
});

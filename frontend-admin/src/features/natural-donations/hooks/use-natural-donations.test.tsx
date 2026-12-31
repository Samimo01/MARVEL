import { act, renderHook, waitFor } from "@testing-library/react";
import { ROLE } from "@/app/auth/permissions";
import { useNaturalDonations } from "@/features/natural-donations/hooks/use-natural-donations";

const mocks = vi.hoisted(() => ({
  useSession: vi.fn(),
  listNaturalDonations: vi.fn(),
  validateNaturalDonation: vi.fn(),
  rejectNaturalDonation: vi.fn(),
  stockInNaturalDonation: vi.fn(),
  planNaturalCollection: vi.fn(),
  getNaturalDonation: vi.fn(),
  updateNaturalItemReception: vi.fn(),
}));

vi.mock("@/app/auth/session-context", () => ({
  useSession: mocks.useSession,
}));
vi.mock("@/features/natural-donations/api", () => ({
  listNaturalDonations: mocks.listNaturalDonations,
  validateNaturalDonation: mocks.validateNaturalDonation,
  rejectNaturalDonation: mocks.rejectNaturalDonation,
  stockInNaturalDonation: mocks.stockInNaturalDonation,
  planNaturalCollection: mocks.planNaturalCollection,
  getNaturalDonation: mocks.getNaturalDonation,
  updateNaturalItemReception: mocks.updateNaturalItemReception,
}));

const donations = [
  {
    id_don_n: "declared-1",
    status: "Declare",
    recovery_mode: "Drop_Off",
    created_at: "2026-01-01T10:00:00Z",
  },
  {
    id_don_n: "collect-1",
    status: "valid",
    recovery_mode: "Collect",
    created_at: "2026-01-02T10:00:00Z",
  },
  {
    id_don_n: "planned-1",
    status: "Collection_Planned",
    recovery_mode: "Collect",
    created_at: "2026-01-03T10:00:00Z",
  },
  {
    id_don_n: "stock-1",
    status: "In_Stock",
    recovery_mode: "Drop_Off",
    created_at: "2026-01-04T10:00:00Z",
  },
  {
    id_don_n: "refused-1",
    status: "Refuse",
    recovery_mode: "Drop_Off",
    created_at: "2026-01-05T10:00:00Z",
  },
];

describe("useNaturalDonations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useSession.mockReturnValue({ roles: [ROLE.collection] });
    mocks.listNaturalDonations.mockResolvedValue(donations);
  });

  it("derives actions from status and collection-manager permissions", async () => {
    const { result } = renderHook(() => useNaturalDonations());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.rows.map((row) => [
      row.canValidate,
      row.canReject,
      row.canStockIn,
      row.canPlan,
    ])).toEqual([
      [true, true, false, false],
      [false, true, true, true],
      [false, true, true, false],
      [false, false, false, false],
      [false, false, false, false],
    ]);
  });

  it("grants management actions when an administrator role is combined with another role", async () => {
    mocks.useSession.mockReturnValue({
      roles: [ROLE.stock, ROLE.administrator],
    });
    const { result } = renderHook(() => useNaturalDonations());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.rows[0].canValidate).toBe(true);
    expect(result.current.rows[1].canPlan).toBe(true);
  });

  it("does not expose management actions to unrelated roles", async () => {
    mocks.useSession.mockReturnValue({ roles: [ROLE.stock] });
    const { result } = renderHook(() => useNaturalDonations());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.rows.every((row) =>
      !row.canValidate && !row.canReject && !row.canStockIn && !row.canPlan,
    )).toBe(true);
  });

  it("reloads data after an action and forwards collection details", async () => {
    mocks.planNaturalCollection.mockResolvedValue({});
    const { result } = renderHook(() => useNaturalDonations());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.planCollection(
        "collect-1",
        "2026-01-10T10:00:00.000Z",
        "12 rue du Test",
      );
    });

    expect(mocks.planNaturalCollection).toHaveBeenCalledWith("collect-1", {
      planned_at: "2026-01-10T10:00:00.000Z",
      collection_address: "12 rue du Test",
    });
    expect(mocks.listNaturalDonations).toHaveBeenCalledTimes(2);
  });

  it("preserves action failures for the caller", async () => {
    mocks.validateNaturalDonation.mockRejectedValue(
      new Error("Validation impossible."),
    );
    const { result } = renderHook(() => useNaturalDonations());
    await waitFor(() => expect(result.current.loading).toBe(false));

    let actionError: unknown;
    await act(async () => {
      try {
        await result.current.validate("declared-1");
      } catch (error) {
        actionError = error;
      }
    });

    expect(actionError).toEqual(new Error("Validation impossible."));
    expect(mocks.listNaturalDonations).toHaveBeenCalledTimes(1);
  });
});

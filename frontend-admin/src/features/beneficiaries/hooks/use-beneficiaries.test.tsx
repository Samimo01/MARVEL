import { act, renderHook, waitFor } from "@testing-library/react";
import { ROLE } from "@/app/auth/permissions";
import { useBeneficiaries } from "@/features/beneficiaries/hooks/use-beneficiaries";

const mocks = vi.hoisted(() => ({
  useSession: vi.fn(),
  listBeneficiaries: vi.fn(),
  getBeneficiary: vi.fn(),
  updateBeneficiaryStatus: vi.fn(),
  closeBeneficiary: vi.fn(),
}));

vi.mock("@/app/auth/session-context", () => ({
  useSession: mocks.useSession,
}));
vi.mock("@/features/beneficiaries/api", () => ({
  listBeneficiaries: mocks.listBeneficiaries,
  getBeneficiary: mocks.getBeneficiary,
  updateBeneficiaryStatus: mocks.updateBeneficiaryStatus,
  closeBeneficiary: mocks.closeBeneficiary,
}));

const row = {
  id_ben_file: "ben-1",
  status: "activated" as const,
  created_at: "2026-01-01",
  beneficiary: {
    id_user: "user-1",
    firstname: "Ada",
    lastname: "Admin",
    nickname: null,
    email: "ada@example.com",
    tel: null,
  },
  origin_request: {
    id_help_req: "request-1",
    nature_need: "Nourriture",
    address: "Alger",
    request_at: "2026-01-01",
    status: "approved",
    reply_at: null,
    reason: null,
    help_request_type: null,
    denomination: null,
    registration_number: null,
    representative_name: null,
    representative_role: null,
    public_support: null,
    number_of_people: null,
    household_composition: null,
    employment_status: null,
    income: null,
  },
};

describe("useBeneficiaries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listBeneficiaries.mockResolvedValue({
      items: [row],
      total: 1,
      page: 1,
      page_size: 20,
    });
  });

  it("loads beneficiaries and exposes collection management", async () => {
    mocks.useSession.mockReturnValue({ roles: [ROLE.collection] });
    const { result } = renderHook(() => useBeneficiaries());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual([row]);
    expect(result.current.canManage).toBe(true);
  });

  it("hides management for unauthorized roles", () => {
    mocks.useSession.mockReturnValue({ roles: [ROLE.volunteer] });
    const { result } = renderHook(() => useBeneficiaries());
    expect(result.current.canManage).toBe(false);
  });

  it("reloads after updating a status", async () => {
    mocks.useSession.mockReturnValue({ roles: [ROLE.administrator] });
    mocks.updateBeneficiaryStatus.mockResolvedValue({ ...row, status: "Suspended" });
    const { result } = renderHook(() => useBeneficiaries());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.updateStatus("ben-1", "Suspended");
    });
    expect(mocks.updateBeneficiaryStatus).toHaveBeenCalledWith("ben-1", "Suspended");
  });

  it("loads a beneficiary detail", async () => {
    mocks.useSession.mockReturnValue({ roles: [ROLE.collection] });
    mocks.getBeneficiary.mockResolvedValue({
      ...row,
      distributions_received: [],
    });
    const { result } = renderHook(() => useBeneficiaries());

    await act(async () => {
      await result.current.openDetail(row);
    });
    expect(result.current.detail?.id_ben_file).toBe("ben-1");
  });
});

import { act, renderHook, waitFor } from "@testing-library/react";
import {
  requestId,
  useRequests,
} from "@/features/requests/hooks/use-requests";

const mocks = vi.hoisted(() => ({
  listProcessingRequests: vi.fn(),
  getRequestDetail: vi.fn(),
  reviewRequest: vi.fn(),
  approveRequest: vi.fn(),
  rejectRequest: vi.fn(),
  requestComplement: vi.fn(),
}));

vi.mock("@/features/requests/api", () => ({
  listProcessingRequests: mocks.listProcessingRequests,
  getRequestDetail: mocks.getRequestDetail,
  reviewRequest: mocks.reviewRequest,
  approveRequest: mocks.approveRequest,
  rejectRequest: mocks.rejectRequest,
  requestComplement: mocks.requestComplement,
}));

describe("requestId", () => {
  it("returns identifiers for help and volunteer requests", () => {
    expect(
      requestId({
        request_type: "individual",
        request: {
          id_help_req: "help-1",
          request_at: "2026-01-01",
          status: "Submissive",
          reply_at: null,
          reason: null,
          id_user_response: null,
          id_user_request: null,
          nature_need: null,
          address: null,
          help_request_type: "individual",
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
      }),
    ).toBe("help-1");
    expect(
      requestId({
        request_type: "volunteer",
        request: {
          id_volunt_req: "volunteer-1",
          request_at: "2026-01-01",
          status: "Submissive",
          reply_at: null,
          reason: null,
          id_user_response: null,
          id_user_request: null,
          availability: null,
          skills: [],
          motivations: null,
        },
      }),
    ).toBe("volunteer-1");
  });
});

describe("useRequests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listProcessingRequests.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      page_size: 20,
    });
  });

  it("loads the first page and exposes request filters", async () => {
    const { result } = renderHook(() => useRequests());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items).toEqual([]);
    expect(result.current.pageSize).toBe(20);
    expect(mocks.listProcessingRequests).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, page_size: 20 }),
    );
  });

  it("loads detail and performs actions before refreshing the list", async () => {
    const detail = {
      request_type: "volunteer",
      request: { id_volunt_req: "req-1", status: "In_progress" },
      documents: [],
    };
    mocks.getRequestDetail.mockResolvedValue(detail);
    mocks.approveRequest.mockResolvedValue(detail);
    const { result } = renderHook(() => useRequests());

    await act(async () => {
      await result.current.openDetail("req-1");
    });
    expect(result.current.detail).toEqual(detail);
    await waitFor(() =>
      expect(mocks.listProcessingRequests).toHaveBeenCalledTimes(1),
    );

    await act(async () => {
      await result.current.approve("req-1");
    });
    expect(mocks.approveRequest).toHaveBeenCalledWith("req-1");
    expect(mocks.listProcessingRequests).toHaveBeenCalledTimes(2);
    expect(result.current.actionLoading).toBe(false);
  });

  it("exposes action failures and rethrows them for the caller", async () => {
    mocks.rejectRequest.mockRejectedValue(new Error("Décision impossible."));
    const { result } = renderHook(() => useRequests());

    await act(async () => {
      await expect(
        result.current.reject("req-1", "Motif"),
      ).rejects.toThrow("Décision impossible.");
    });
    expect(result.current.error).toBe("Décision impossible.");
    expect(result.current.actionLoading).toBe(false);
  });
});

import { act, renderHook, waitFor } from "@testing-library/react";
import { ROLE } from "@/app/auth/permissions";
import { useCampaigns } from "@/features/campaigns/hooks/use-campaigns";

const mocks = vi.hoisted(() => ({
  reload: vi.fn(),
  publishCampaign: vi.fn(),
  closeCampaign: vi.fn(),
  deleteCampaign: vi.fn(),
  createCampaign: vi.fn(),
  updateCampaign: vi.fn(),
  deactivateCampaign: vi.fn(),
  useAsyncResource: vi.fn(),
  useSession: vi.fn(),
}));

vi.mock("@/hooks/use-async-resource", () => ({
  useAsyncResource: mocks.useAsyncResource,
}));
vi.mock("@/app/auth/session-context", () => ({
  useSession: mocks.useSession,
}));
vi.mock("@/features/campaigns/api", () => ({
  listCampaigns: vi.fn(),
  publishCampaign: mocks.publishCampaign,
  closeCampaign: mocks.closeCampaign,
  deleteCampaign: mocks.deleteCampaign,
  createCampaign: mocks.createCampaign,
  updateCampaign: mocks.updateCampaign,
  deactivateCampaign: mocks.deactivateCampaign,
  getCampaign: vi.fn(),
  getCampaignGauge: vi.fn(),
  getCampaignDonations: vi.fn(),
}));

describe("useCampaigns", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAsyncResource.mockReturnValue({
      data: [
        { id_campaign: "draft", title: "Brouillon", status: "Draft" },
        { id_campaign: "closed", title: "Clôturée", status: "closed" },
        { id_campaign: "active", title: "Active", status: "Published" },
      ],
      loading: false,
      error: "",
      reload: mocks.reload,
    });
  });

  it("allows collection managers to manage campaigns", () => {
    mocks.useSession.mockReturnValue({ roles: [ROLE.collection] });
    const { result } = renderHook(() => useCampaigns());

    expect(result.current.rows[0]).toMatchObject({
      canPublish: true,
      canClose: true,
      canEdit: true,
    });
    expect(result.current.rows[1].canPublish).toBe(false);
  });

  it("does not expose management actions outside collection/admin roles", () => {
    mocks.useSession.mockReturnValue({ roles: [ROLE.stock] });
    const { result } = renderHook(() => useCampaigns());

    expect(result.current.rows.every((row) => !row.canEdit)).toBe(true);
  });

  it("reloads after publishing a campaign", async () => {
    mocks.useSession.mockReturnValue({ roles: [ROLE.administrator] });
    mocks.publishCampaign.mockResolvedValue({});
    mocks.reload.mockResolvedValue(undefined);
    const { result } = renderHook(() => useCampaigns());

    await act(async () => {
      await result.current.publish("draft");
    });
    await waitFor(() => expect(mocks.reload).toHaveBeenCalled());
  });
});

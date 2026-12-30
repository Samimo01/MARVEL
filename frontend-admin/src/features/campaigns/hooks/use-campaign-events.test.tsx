import { act, renderHook } from "@testing-library/react";
import { useCampaignEvents } from "@/features/campaigns/hooks/use-campaign-events";

const mocks = vi.hoisted(() => ({
  reload: vi.fn(),
  useAsyncResource: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
}));

vi.mock("@/hooks/use-async-resource", () => ({
  useAsyncResource: mocks.useAsyncResource,
}));
vi.mock("@/features/campaigns/api", () => ({
  createEvent: mocks.createEvent,
  updateEvent: mocks.updateEvent,
  deleteEvent: mocks.deleteEvent,
  listEvents: vi.fn(),
  listCampaigns: vi.fn(),
}));

describe("useCampaignEvents", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAsyncResource.mockReturnValue({
      data: {
        events: [{ id_event: "event-1", title: "Collecte", id_campaign: "campaign-1" }],
        campaignOptions: [{ id_campaign: "campaign-1", title: "Hiver" }],
      },
      loading: false,
      error: "",
      reload: mocks.reload,
    });
  });

  it("exposes event rows and campaign options", () => {
    const { result } = renderHook(() => useCampaignEvents());

    expect(result.current.events).toHaveLength(1);
    expect(result.current.campaignOptions).toEqual([
      { id_campaign: "campaign-1", title: "Hiver" },
    ]);
  });

  it("reloads after creating an event", async () => {
    mocks.createEvent.mockResolvedValue({});
    mocks.reload.mockResolvedValue(undefined);
    const { result } = renderHook(() => useCampaignEvents());

    await act(async () => {
      await result.current.create("campaign-1", { title: "Collecte" });
    });
    expect(mocks.reload).toHaveBeenCalledTimes(1);
  });
});

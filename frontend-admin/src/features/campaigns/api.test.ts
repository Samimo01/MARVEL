import {
  closeCampaign,
  createCampaign,
  deactivateCampaign,
  deleteCampaign,
  getCampaign,
  getCampaignDonations,
  getCampaignGauge,
  listCampaigns,
  listEvents,
  publishCampaign,
  updateCampaign,
  createEvent,
  updateEvent,
  deleteEvent,
} from "@/features/campaigns/api";

afterEach(() => {
  vi.unstubAllGlobals();
});

function mockJson(value: unknown, status = 200) {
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

describe("campaigns api", () => {
  it("lists campaigns and a campaign by id", async () => {
    const campaigns = [{ id_campaign: "campaign-1", title: "Hiver", status: "Draft" }];
    let fetchMock = mockJson(campaigns);
    await expect(listCampaigns()).resolves.toEqual(campaigns);
    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/campaigns");

    vi.clearAllMocks();
    fetchMock = mockJson(campaigns[0]);
    await expect(getCampaign("campaign-1")).resolves.toEqual(campaigns[0]);
    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/campaigns/campaign-1");
  });

  it("creates and updates campaigns with JSON bodies", async () => {
    const campaign = { id_campaign: "campaign-1", title: "Hiver", status: "Draft" };
    const fetchMock = mockJson(campaign);

    await createCampaign({ title: "Hiver", goal: 100000 });
    await updateCampaign("campaign-1", { title: "Hiver modifiée" });

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/campaigns");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST" });
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({
      title: "Hiver",
      goal: 100000,
    });
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe("/api/v1/campaigns/campaign-1");
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "PUT" });
  });

  it("uses dedicated endpoints for publish, close, deactivate and delete", async () => {
    const campaign = { id_campaign: "campaign-1", title: "Hiver", status: "Published" };
    const fetchMock = mockJson(campaign);

    await publishCampaign("campaign-1");
    await closeCampaign("campaign-1");
    await deactivateCampaign("campaign-1");
    mockJson(undefined, 204);
    await deleteCampaign("campaign-1");

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/campaigns/campaign-1/publish");
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe("/api/v1/campaigns/campaign-1/close");
    expect((fetchMock.mock.calls[2][0] as URL).pathname).toBe("/api/v1/campaigns/campaign-1/deactivate");
  });

  it("loads gauge and donations for a campaign detail", async () => {
    const gauge = { id_campaign: "campaign-1", goal: 100000, collected: 25000, percentage: 25 };
    const donations = [{ id_don_f: "don-1", amount: 25000, status: "Received", created_at: "2026-01-01", is_anonymous: false }];
    let fetchMock = mockJson(gauge);
    await expect(getCampaignGauge("campaign-1")).resolves.toEqual(gauge);
    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/campaigns/campaign-1/gauge");

    vi.clearAllMocks();
    fetchMock = mockJson(donations);
    await expect(getCampaignDonations("campaign-1")).resolves.toEqual(donations);
    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/campaigns/campaign-1/donations");
  });

  it("filters events by campaign and manipulates event resources", async () => {
    const event = {
      id_event: "event-1",
      id_campaign: "campaign-1",
      title: "Collecte",
      created_at: "2026-01-01",
      updated_at: "2026-01-01",
    };
    const fetchMock = mockJson([event]);

    await listEvents("campaign-1");
    expect((fetchMock.mock.calls[0][0] as URL).searchParams.get("id_campaign")).toBe("campaign-1");

    mockJson(event);
    await createEvent("campaign-1", { title: "Collecte", place: "Alger" });
    await updateEvent("event-1", { title: "Collecte modifiée" });
    mockJson(undefined, 204);
    await deleteEvent("event-1");
  });
});

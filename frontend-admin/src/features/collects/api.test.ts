import {
  confirmCollect,
  listCollects,
  updateCollect,
} from "@/features/collects/api";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubJson(value: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      json: async () => value,
      text: async () => JSON.stringify(value),
    }),
  );
  return vi.mocked(fetch);
}

describe("collects api", () => {
  it("lists collects from the collects endpoint", async () => {
    const fetchMock = stubJson([]);

    await listCollects();

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe(
      "/api/v1/collects",
    );
  });

  it("updates a collect with a PATCH payload", async () => {
    const fetchMock = stubJson({
      id_collect: "collect-1",
      place: "12 rue du Test",
      planned_at: "2026-01-10T10:00:00.000Z",
      status: "Planned",
      id_user: "user-1",
    });
    const payload = {
      planned_at: "2026-01-10T10:00:00.000Z",
      place: "12 rue du Test",
    };

    await updateCollect("collect-1", payload);

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe(
      "/api/v1/collects/collect-1",
    );
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PATCH" });
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual(
      payload,
    );
  });

  it("confirms collection receipt", async () => {
    const fetchMock = stubJson({ id_don_n: "donation-1", items: [] });

    await confirmCollect("collect-1");

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe(
      "/api/v1/collects/collect-1/confirm",
    );
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST" });
  });
});

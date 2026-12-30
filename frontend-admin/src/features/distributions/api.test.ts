import {
  cancelDistribution,
  confirmDistribution,
  createDistribution,
  getDistribution,
  listDistributions,
  stockOutDistribution,
  updateDistribution,
} from "@/features/distributions/api";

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

describe("distributions api", () => {
  it("lists distributions with filters", async () => {
    stubJson([]);
    const fetchMock = vi.mocked(fetch);

    await listDistributions({
      status: "Planned",
      id_ben_file: "ben-1",
      date_from: "2026-01-01",
      date_to: "2026-01-31",
    });

    const [url] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/distributions");
    expect(url.searchParams.get("status")).toBe("Planned");
    expect(url.searchParams.get("id_ben_file")).toBe("ben-1");
  });

  it("gets one distribution", async () => {
    const distribution = {
      id_distribution: "dist-1",
      id_ben_file: "ben-1",
      status: "Planned",
      distribution_date: null,
      created_at: "2026-01-01",
      created_by: null,
      lines: [],
    };
    stubJson(distribution);
    await expect(getDistribution("dist-1")).resolves.toEqual(distribution);
  });

  it("creates and updates distributions with stock lines", async () => {
    const distribution = { id_distribution: "dist-1", status: "Planned" };
    const fetchMock = stubJson(distribution);

    await createDistribution({
      id_ben_file: "ben-1",
      distribution_date: null,
      lines: [{ id_stock: "stock-1", quantity: "12" }],
    });
    await updateDistribution("dist-1", {
      lines: [{ id_stock: "stock-1", quantity: "10" }],
    });

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/distributions");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST" });
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({
      id_ben_file: "ben-1",
      distribution_date: null,
      lines: [{ id_stock: "stock-1", quantity: "12" }],
    });
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe("/api/v1/distributions/dist-1");
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "PUT" });
  });

  it("executes stock-out, confirmation and cancellation transitions", async () => {
    const fetchMock = stubJson({ id_distribution: "dist-1", status: "Exited" });

    await stockOutDistribution("dist-1");
    await confirmDistribution("dist-1");
    await cancelDistribution("dist-1");

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/distributions/dist-1/stock-out");
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe("/api/v1/distributions/dist-1/confirm-delivery");
    expect((fetchMock.mock.calls[2][0] as URL).pathname).toBe("/api/v1/distributions/dist-1/cancel");
  });
});

import {
  closeBeneficiary,
  getBeneficiary,
  listBeneficiaries,
  listBeneficiaryDistributions,
  updateBeneficiaryStatus,
} from "@/features/beneficiaries/api";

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

describe("beneficiaries api", () => {
  it("lists beneficiaries with search, status and pagination", async () => {
    stubJson({ items: [], total: 0, page: 2, page_size: 20 });
    const fetchMock = vi.mocked(fetch);

    await listBeneficiaries({
      search: "Ada",
      status: "activated",
      page: 2,
      page_size: 20,
    });

    const [url] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/beneficiary-files");
    expect(url.searchParams.get("search")).toBe("Ada");
    expect(url.searchParams.get("status")).toBe("activated");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("page_size")).toBe("20");
  });

  it("gets a beneficiary detail", async () => {
    const detail = {
      id_ben_file: "ben-1",
      status: "activated",
      created_at: "2026-01-01",
      beneficiary: { firstname: "Ada", lastname: "Admin", email: "ada@example.com" },
      origin_request: { status: "approved", request_at: "2026-01-01" },
      distributions_received: [],
    };
    stubJson(detail);
    await expect(getBeneficiary("ben-1")).resolves.toEqual(detail);
  });

  it("suspends, reactivates and closes beneficiary files", async () => {
    const detail = { id_ben_file: "ben-1", status: "Suspended" };
    const fetchMock = stubJson(detail);

    await updateBeneficiaryStatus("ben-1", "Suspended");
    await updateBeneficiaryStatus("ben-1", "activated");
    await closeBeneficiary("ben-1");

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/beneficiary-files/ben-1/status");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PATCH" });
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({
      status: "Suspended",
    });
    expect((fetchMock.mock.calls[2][0] as URL).pathname).toBe("/api/v1/beneficiary-files/ben-1/close");
    expect(fetchMock.mock.calls[2][1]).toMatchObject({ method: "POST" });
  });

  it("lists distributions received by a beneficiary", async () => {
    const distributions = [{
      id_distribution: "dist-1",
      id_ben_file: "ben-1",
      status: "Delivered",
      distribution_date: "2026-01-01",
      created_by: null,
      created_at: "2026-01-01",
      lines: [],
    }];
    stubJson(distributions);
    await expect(listBeneficiaryDistributions("ben-1")).resolves.toEqual(distributions);
  });
});

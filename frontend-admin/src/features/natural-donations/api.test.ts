import {
  getNaturalDonation,
  listNaturalDonations,
  planNaturalCollection,
  rejectNaturalDonation,
  stockInNaturalDonation,
  updateNaturalItemReception,
  validateNaturalDonation,
} from "@/features/natural-donations/api";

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

describe("natural donations api", () => {
  it("lists donations with an optional status filter", async () => {
    const fetchMock = stubJson([]);

    await listNaturalDonations("Declare");

    const [url] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/donations/natural");
    expect(url.searchParams.get("status")).toBe("Declare");
  });

  it("loads donation details", async () => {
    const fetchMock = stubJson({ id_don_n: "donation-1", items: [] });

    await getNaturalDonation("donation-1");

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe(
      "/api/v1/donations/natural/donation-1",
    );
  });

  it("validates and rejects donations with the required request data", async () => {
    const fetchMock = stubJson({ id_don_n: "donation-1", status: "valid" });

    await validateNaturalDonation("donation-1");
    await rejectNaturalDonation("donation-1", "Articles indisponibles");

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe(
      "/api/v1/donations/natural/donation-1/validate",
    );
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST" });
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe(
      "/api/v1/donations/natural/donation-1/reject",
    );
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "POST" });
    expect(JSON.parse(fetchMock.mock.calls[1][1]?.body as string)).toEqual({
      refusal_reason: "Articles indisponibles",
    });
  });

  it("plans a collection and records stock intake", async () => {
    const fetchMock = stubJson({ id_don_n: "donation-1" });
    const collection = {
      planned_at: "2026-01-10T10:00:00.000Z",
      collection_address: "12 rue du Test",
    };

    await planNaturalCollection("donation-1", collection);
    await stockInNaturalDonation("donation-1");

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe(
      "/api/v1/donations/natural/donation-1/collects",
    );
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST" });
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual(
      collection,
    );
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe(
      "/api/v1/donations/natural/donation-1/stock-in",
    );
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "POST" });
  });

  it("updates a donation item's reception", async () => {
    const fetchMock = stubJson({});
    const reception = {
      received_quantity: 2,
      received_state: "Bon état",
      is_compliant: false,
      non_compliant_reason: "Emballage endommagé",
    };

    await updateNaturalItemReception("donation-1", "item-1", reception);

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe(
      "/api/v1/donations/natural/donation-1/items/item-1/reception",
    );
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PUT" });
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual(
      reception,
    );
  });
});

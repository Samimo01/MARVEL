import {
  adjustStockQuantity,
  createStock,
  deleteStock,
  getStock,
  listObjectTypes,
  listStockItems,
  listStockNaturalItems,
  updateStock,
} from "@/features/stock/api";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubJson(value: unknown, status = 200) {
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

describe("stock api", () => {
  it("lists stock with search, category and object type filters", async () => {
    const rows = [{ id_stock: "stock-1", title: "Riz", available_quantity: "12", limit_alert: "5" }];
    const fetchMock = stubJson(rows);

    await expect(
      listStockItems({ search: "riz", category: "Alimentaire", object_type_id: "object-1" }),
    ).resolves.toEqual(rows);

    const [url] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/stocks");
    expect(url.searchParams.get("search")).toBe("riz");
    expect(url.searchParams.get("category")).toBe("Alimentaire");
    expect(url.searchParams.get("object_type_id")).toBe("object-1");
  });

  it("gets and creates stock resources", async () => {
    const stock = { id_stock: "stock-1", id_object: "object-1", title: "Riz", available_quantity: "12", limit_alert: "5" };
    const fetchMock = stubJson(stock);

    await getStock("stock-1");
    await createStock({ id_object: "object-1", title: "Riz", limit_alert: "5" });

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/stocks/stock-1");
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe("/api/v1/stocks");
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "POST" });
  });

  it("updates stock and adjusts quantity with PATCH JSON", async () => {
    const stock = { id_stock: "stock-1", title: "Riz", available_quantity: "20", limit_alert: "5" };
    const fetchMock = stubJson(stock);

    await updateStock("stock-1", { title: "Riz complet", limit_alert: "8" });
    await adjustStockQuantity("stock-1", { quantity: "20", reason: "Inventaire" });

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/stocks/stock-1");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PUT" });
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe("/api/v1/stocks/stock-1/quantity");
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "PATCH" });
    expect(JSON.parse(fetchMock.mock.calls[1][1]?.body as string)).toEqual({
      quantity: "20",
      reason: "Inventaire",
    });
  });

  it("lists natural items and object types", async () => {
    const items = [{ id_nat: "nat-1", id_don_n: "don-1", description: "Cartons", received_quantity: "12" }];
    const types = [{ id_object: "object-1", name: "Alimentaire", description: null, is_active: true }];
    let fetchMock = stubJson(items);

    await expect(listStockNaturalItems("stock-1", "carton")).resolves.toEqual(items);
    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/stocks/stock-1/items");
    expect((fetchMock.mock.calls[0][0] as URL).searchParams.get("search")).toBe("carton");

    vi.clearAllMocks();
    fetchMock = stubJson(types);
    await expect(listObjectTypes()).resolves.toEqual(types);
    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/object-types");
  });

  it("deletes stock", async () => {
    const fetchMock = stubJson(undefined, 204);
    await deleteStock("stock-1");
    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/stocks/stock-1");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "DELETE" });
  });
});

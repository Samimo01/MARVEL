import {
  createExpense,
  getBudgetSummary,
  getFund,
  listExpenses,
  listFunds,
  listTreasuryEvents,
  updateExpense,
} from "@/features/treasury/api";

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

describe("treasury api", () => {
  it("loads budget, funds and treasury events", async () => {
    stubJson({ total_donations: 1000, total_income: 500, total_expenses: 300, balance: 1200 });
    await getBudgetSummary();
    stubJson([{ id_fund: "fund-1", amount: -300, transaction_at: "2026-01-01" }]);
    await listFunds();
    stubJson([{ id_event: "event-1", id_campaign: "campaign-1", title: "Collecte" }]);
    await listTreasuryEvents();
  });

  it("gets one fund and lists filtered expenses", async () => {
    const fetchMock = stubJson({ id_fund: "fund-1", amount: -300, transaction_at: "2026-01-01" });
    await getFund("fund-1");
    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/funds/fund-1");

    vi.clearAllMocks();
    stubJson([]);
    await listExpenses("event-1", {
      category: "Transport",
      start_date: "2026-01-01T00:00:00Z",
      limit: 50,
      offset: 0,
    });
    const [url] = vi.mocked(fetch).mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/funds/event-1/expenses");
    expect(url.searchParams.get("category")).toBe("Transport");
    expect(url.searchParams.get("limit")).toBe("50");
  });

  it("creates and updates expenses with multipart FormData", async () => {
    const fund = { id_fund: "fund-1", amount: -300, transaction_at: "2026-01-01" };
    const fetchMock = stubJson(fund);

    const created = new FormData();
    created.append("amount", "300");
    created.append("category", "Transport");
    await createExpense("event-1", created);

    const updated = new FormData();
    updated.append("amount", "250");
    await updateExpense("event-1", "fund-1", updated);

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/funds/event-1/expenses");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST" });
    expect(fetchMock.mock.calls[0][1]?.body).toBe(created);
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe("/api/v1/funds/event-1/expenses/fund-1");
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "PUT" });
  });
});

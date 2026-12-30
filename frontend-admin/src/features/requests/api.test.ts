import {
  approveRequest,
  getRequestDetail,
  listProcessingRequests,
  openSupportingDocument,
  rejectRequest,
  requestComplement,
  reviewRequest,
} from "@/features/requests/api";
import * as apiClient from "@/app/api-client";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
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

describe("requests api", () => {
  it("lists requests with type, status, dates and pagination filters", async () => {
    stubJson({ items: [], total: 0, page: 2, page_size: 20 });
    const fetchMock = vi.mocked(fetch);

    await listProcessingRequests({
      type: "volunteer",
      status: "In_progress",
      date_from: "2026-01-01T00:00:00",
      date_to: "2026-01-31T23:59:59",
      page: 2,
      page_size: 20,
    });

    const [url] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/v1/requests");
    expect(url.searchParams.get("type")).toBe("volunteer");
    expect(url.searchParams.get("status")).toBe("In_progress");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("page_size")).toBe("20");
  });

  it("gets request details and reviews a request", async () => {
    const detail = { request_type: "volunteer", request: { id_volunt_req: "req-1" }, documents: [] };
    const fetchMock = stubJson(detail);

    await expect(getRequestDetail("req-1")).resolves.toEqual(detail);
    await reviewRequest("req-1");

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/requests/req-1");
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe("/api/v1/requests/req-1/review");
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "PATCH" });
  });

  it("approves, rejects and requests a complement with the appropriate methods", async () => {
    const fetchMock = stubJson({ request_type: "help", request: { id_help_req: "req-1" }, documents: [] });

    await approveRequest("req-1");
    await rejectRequest("req-1", "Dossier incomplet");
    await requestComplement("req-1", "Merci de joindre un justificatif");

    expect((fetchMock.mock.calls[0][0] as URL).pathname).toBe("/api/v1/requests/req-1/approve");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST" });
    expect((fetchMock.mock.calls[1][0] as URL).pathname).toBe("/api/v1/requests/req-1/reject");
    expect(JSON.parse(fetchMock.mock.calls[1][1]?.body as string)).toEqual({
      reason: "Dossier incomplet",
    });
    expect((fetchMock.mock.calls[2][0] as URL).pathname).toBe("/api/v1/requests/req-1/request-complement");
    expect(JSON.parse(fetchMock.mock.calls[2][1]?.body as string)).toEqual({
      reason: "Merci de joindre un justificatif",
    });
  });

  it("opens a request document through the shared document client", async () => {
    const openDocument = vi
      .spyOn(apiClient, "apiOpenDocument")
      .mockResolvedValue(undefined);

    await openSupportingDocument("request-1", "document-1");

    expect(openDocument).toHaveBeenCalledWith(
      "/requests/request-1/documents/document-1",
    );
  });
});

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import RequestsPage from "@/features/requests/pages/requests-page";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  useRequests: vi.fn(),
  openSupportingDocument: vi.fn(),
}));

vi.mock("@/features/requests/hooks/use-requests", () => ({
  useRequests: mocks.useRequests,
  requestId: (item: {
    request: { id_help_req?: string; id_volunt_req?: string };
  }) => item.request.id_help_req ?? item.request.id_volunt_req,
}));
vi.mock("@/features/requests/api", () => ({
  openSupportingDocument: mocks.openSupportingDocument,
}));

const volunteerRow = {
  request_type: "volunteer" as const,
  request: {
    id_volunt_req: "vol-1",
    request_at: "2026-01-01T10:00:00Z",
    status: "Submissive" as const,
    reply_at: null,
    reason: null,
    id_user_response: null,
    id_user_request: "user-1",
    availability: "Weekends",
    skills: ["Logistique"],
    motivations: "Aider la communauté",
  },
};

const volunteerDetail = {
  request_type: "volunteer" as const,
  request: {
    ...volunteerRow.request,
    status: "In_progress" as const,
  },
  documents: [],
};

describe("RequestsPage", () => {
  const setters = {
    setRequestType: vi.fn(),
    setStatus: vi.fn(),
    setDateFrom: vi.fn(),
    setDateTo: vi.fn(),
    setPage: vi.fn(),
    reload: vi.fn(),
    openDetail: vi.fn(),
    review: vi.fn(),
    approve: vi.fn(),
    reject: vi.fn(),
    requestComplement: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    mocks.useRequests.mockReturnValue({
      items: [volunteerRow],
      total: 45,
      page: 1,
      pageSize: 20,
      loading: false,
      error: "",
      requestType: "all",
      status: "all",
      dateFrom: "",
      dateTo: "",
      detail: null,
      detailLoading: false,
      detailError: "",
      actionLoading: false,
      ...setters,
    });
    mocks.openSupportingDocument.mockResolvedValue(undefined);
  });

  function renderPage() {
    return render(
      <MemoryRouter>
        <RequestsPage />
      </MemoryRouter>,
    );
  }

  it("renders requests, updates filters and paginates", () => {
    renderPage();

    expect(screen.getAllByText("Bénévolat").length).toBeGreaterThan(0);
    fireEvent.change(
      screen.getByRole("combobox", { name: "Filtrer par type de demande" }),
      {
        target: { value: "volunteer" },
      },
    );
    fireEvent.change(
      screen.getByRole("combobox", { name: "Filtrer par statut" }),
      {
        target: { value: "In_progress" },
      },
    );
    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));

    expect(setters.setRequestType).toHaveBeenCalledWith("volunteer");
    expect(setters.setStatus).toHaveBeenCalledWith("In_progress");
    expect(setters.setPage).toHaveBeenCalledWith(2);
    expect(screen.getByText("1–20 sur 45")).toBeInTheDocument();
  });

  it.each([
    ["fr", "Demandes à traiter", "Tous les types"],
    ["en", "Requests to review", "All types"],
    ["ar", "الطلبات قيد المراجعة", "جميع الأنواع"],
  ])("translates the requests page in %s", async (locale, title, allTypes) => {
    await i18n.changeLanguage(locale);
    renderPage();

    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: allTypes })).toBeInTheDocument();
  });

  it("shows volunteer details when a row is opened", () => {
    mocks.useRequests.mockReturnValue({
      ...mocks.useRequests(),
      detail: volunteerDetail,
    });
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Détail" }));

    expect(setters.openDetail).toHaveBeenCalledWith("vol-1");
    expect(screen.getByText("Aider la communauté")).toBeInTheDocument();
    expect(screen.getByText("Weekends")).toBeInTheDocument();
  });

  it("shows list errors with a retry action", () => {
    mocks.useRequests.mockReturnValue({
      ...mocks.useRequests(),
      error: "Service indisponible.",
    });
    renderPage();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Service indisponible.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(setters.reload).toHaveBeenCalledTimes(1);
  });

  it("shows a success toast after approving a request", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    setters.approve.mockResolvedValue(undefined);
    mocks.useRequests.mockReturnValue({
      ...mocks.useRequests(),
      items: [
        {
          ...volunteerRow,
          request: { ...volunteerRow.request, status: "In_progress" as const },
        },
      ],
    });
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Approuver" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Demande approuvée.",
      ),
    );
    expect(setters.approve).toHaveBeenCalledWith("vol-1");
    confirm.mockRestore();
  });
});

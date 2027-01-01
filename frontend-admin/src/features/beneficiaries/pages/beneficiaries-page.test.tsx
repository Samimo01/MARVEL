import { screen } from "@testing-library/react";
import BeneficiariesPage from "@/features/beneficiaries/pages/beneficiaries-page";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  useBeneficiaries: vi.fn(),
}));

vi.mock("@/features/beneficiaries/hooks/use-beneficiaries", () => ({
  useBeneficiaries: mocks.useBeneficiaries,
}));

describe("BeneficiariesPage", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    mocks.useBeneficiaries.mockReturnValue({
      data: [],
      loading: false,
      error: "",
      reload: vi.fn(),
      total: 0,
      page: 1,
      pageSize: 20,
      search: "",
      setSearch: vi.fn(),
      status: "all",
      setStatus: vi.fn(),
      statuses: ["activated", "Suspended", "Closed"],
      setPage: vi.fn(),
      canManage: false,
      detail: null,
      detailLoading: false,
      detailError: "",
      openDetail: vi.fn(),
      updateStatus: vi.fn(),
      close: vi.fn(),
    });
  });

  it.each([
    ["fr", "Bénéficiaires", "Tous les statuts"],
    ["en", "Beneficiaries", "All statuses"],
    ["ar", "المستفيدون", "جميع الحالات"],
  ])(
    "translates the beneficiaries page in %s",
    async (locale, title, allStatuses) => {
      await i18n.changeLanguage(locale);
      render(<BeneficiariesPage />);

      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
      expect(
        screen.getByRole("option", { name: allStatuses }),
      ).toBeInTheDocument();
    },
  );
});

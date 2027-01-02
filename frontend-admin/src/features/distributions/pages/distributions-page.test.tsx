import { screen } from "@testing-library/react";
import DistributionsPage from "@/features/distributions/pages/distributions-page";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  useDistributions: vi.fn(),
}));

vi.mock("@/features/distributions/hooks/use-distributions", () => ({
  useDistributions: mocks.useDistributions,
}));

describe("DistributionsPage", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    mocks.useDistributions.mockReturnValue({
      data: [],
      loading: false,
      error: "",
      reload: vi.fn(),
      status: "all",
      setStatus: vi.fn(),
      statuses: ["Planned", "Exited", "Delivered_confirmed", "Canceled"],
      stocks: [],
      beneficiaries: [],
      beneficiaryNames: {},
      detail: null,
      detailLoading: false,
      detailError: "",
      openDetail: vi.fn(),
      canManage: true,
      canPerformStockActions: true,
      create: vi.fn(),
      update: vi.fn(),
      stockOut: vi.fn(),
      confirm: vi.fn(),
      cancel: vi.fn(),
    });
  });

  it.each([
    ["fr", "Distributions", "Tous les statuts"],
    ["en", "Distributions", "All statuses"],
    ["ar", "التوزيعات", "جميع الحالات"],
  ])(
    "translates the distributions page in %s",
    async (locale, title, allStatuses) => {
      await i18n.changeLanguage(locale);
      render(<DistributionsPage />);

      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
      expect(
        screen.getByRole("option", { name: allStatuses }),
      ).toBeInTheDocument();
    },
  );
});

import { screen } from "@testing-library/react";
import StockPage from "@/features/stock/pages/stock-page";
import { renderWithToast as render } from "@/test/render-with-toast";
import i18n from "@/i18n/config";

const mocks = vi.hoisted(() => ({
  useStock: vi.fn(),
}));

vi.mock("@/features/stock/hooks/use-stock", () => ({
  useStock: mocks.useStock,
}));

describe("StockPage", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    mocks.useStock.mockReturnValue({
      data: [],
      loading: false,
      error: "",
      reload: vi.fn(),
      search: "",
      setSearch: vi.fn(),
      category: "all",
      setCategory: vi.fn(),
      status: "all",
      setStatus: vi.fn(),
      categories: ["Alimentaire"],
      statuses: ["available", "low"],
      objectTypes: [],
      canDelete: false,
      create: vi.fn(),
      update: vi.fn(),
      adjust: vi.fn(),
      remove: vi.fn(),
      listItems: vi.fn(),
    });
  });

  it.each([
    ["fr", "Stock", "Toutes les catégories"],
    ["en", "Stock", "All categories"],
    ["ar", "المخزون", "جميع الفئات"],
  ])(
    "translates the stock page in %s",
    async (locale, title, allCategories) => {
      await i18n.changeLanguage(locale);
      render(<StockPage />);

      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
      expect(
        screen.getByRole("option", { name: allCategories }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("option", {
          name:
            locale === "fr" ? "Nourriture" : locale === "en" ? "Food" : "طعام",
        }),
      ).toBeInTheDocument();
    },
  );
});

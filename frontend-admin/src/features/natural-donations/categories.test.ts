import { translateCategoryName } from "@/features/natural-donations/categories";

describe("translateCategoryName", () => {
  it("normalizes accented raw category values before looking them up", () => {
    const t = vi.fn((key: string) => key);

    expect(translateCategoryName("  Vêtements  ", t)).toBe(
      "categoryNames.clothing",
    );
    expect(t).toHaveBeenCalledWith("categoryNames.clothing");
  });

  it("preserves unknown backend-managed category values", () => {
    const t = vi.fn((key: string) => key);

    expect(translateCategoryName("Catégorie personnalisée", t)).toBe(
      "Catégorie personnalisée",
    );
    expect(t).not.toHaveBeenCalled();
  });
});

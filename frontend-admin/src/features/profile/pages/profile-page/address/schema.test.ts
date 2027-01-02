import { getTranslations } from "@/i18n";
import i18n from "@/i18n/config";
import { createAddressSchema } from "./schema";

describe("addressSchema", () => {
  it.each([
    ["fr", "Le pays est obligatoire."],
    ["en", "Country is required."],
    ["ar", "البلد مطلوب."],
  ])("localizes required address fields in %s", async (locale, message) => {
    await i18n.changeLanguage(locale);
    const result = createAddressSchema(getTranslations("profile")).safeParse({
      country: "",
      cityState: "City",
      postalCode: "12345",
      taxId: "tax-1",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(message);
    }
  });
});
